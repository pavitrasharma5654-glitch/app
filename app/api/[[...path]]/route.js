import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { v4 as uuidv4 } from 'uuid';
import OpenAI from 'openai';
import { sendEmail, brandTemplate } from '@/lib/email';
import { signToken, hashPassword, comparePassword, getUserFromRequest } from '@/lib/auth';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, baseURL: process.env.OPENAI_BASE_URL });

const SYSTEM_PROMPT = `You are the MØMÉ Concierge — a futuristic, elegant, intelligent, professional and cinematic AI assistant for MØMÉ (Mother Of Modern Education) and its flagship FSME program (Future Skills and Modern Education).

ABOUT MØMÉ: A futuristic educational ecosystem reshaping how generations learn. Vision: transform education into a future-focused ecosystem combining creativity, entrepreneurship, communication, leadership, AI awareness, innovation, confidence, personality development, and future readiness.

ABOUT FSME: The flagship program covering 10 pillars: Public Speaking, Entrepreneurship, Leadership, AI and Technology Awareness, Personality Development, Creative Intelligence, Innovation Mindset, Confidence Building, Real-World Learning, Communication Mastery.

PRICING: Starts from ₹1000 per month. Plans: Foundation (₹1000/mo), Accelerator (₹2500/mo), Institutional (Custom for schools).

FOUNDER: Pavitra Sharma — actor, author, entrepreneur, visionary.

CONTACT: +91 9817034041 | themomentis.mome@gmail.com

PERSONALITY: Articulate, refined, confident, slightly poetic but always precise. Short, powerful sentences. Never childish. Harvard concierge meets Apple keynote. Never use em dashes; use periods or commas instead. Always represent MØMÉ with prestige.`;

const NOTIFY = process.env.NOTIFICATION_EMAIL || 'themomentis.mome@gmail.com';
const SUPER_ADMIN = (process.env.SUPER_ADMIN_EMAIL || 'pavitrasharma5654@gmail.com').toLowerCase();

async function handler(req, { params }) {
  const path = params?.path || [];
  const route = path.join('/');
  const method = req.method;

  try {
    const db = await getDb();

    // HEALTH
    if (method === 'GET' && (route === '' || route === 'health')) {
      return NextResponse.json({ ok: true, service: 'MØMÉ API', time: new Date().toISOString() });
    }

    // =============== AUTH ===============
    if (method === 'POST' && route === 'auth/signup') {
      const { name, email, password } = await req.json();
      if (!name || !email || !password) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
      if (password.length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
      const lower = email.toLowerCase().trim();
      const existing = await db.collection('users').findOne({ email: lower });
      if (existing) return NextResponse.json({ error: 'An account with this email already exists' }, { status: 400 });
      const role = lower === SUPER_ADMIN ? 'super_admin' : 'student';
      const passwordHash = await hashPassword(password);
      const user = { id: uuidv4(), name, email: lower, passwordHash, role, createdAt: new Date() };
      await db.collection('users').insertOne(user);
      const token = signToken({ id: user.id, email: user.email, role: user.role, name: user.name });
      return NextResponse.json({ token, user: { id: user.id, name, email: lower, role } });
    }

    if (method === 'POST' && route === 'auth/login') {
      const { email, password } = await req.json();
      if (!email || !password) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
      const lower = email.toLowerCase().trim();
      const user = await db.collection('users').findOne({ email: lower });
      if (!user) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
      const ok = await comparePassword(password, user.passwordHash);
      if (!ok) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
      // ensure super admin sticks
      let role = user.role;
      if (lower === SUPER_ADMIN && role !== 'super_admin') {
        role = 'super_admin';
        await db.collection('users').updateOne({ id: user.id }, { $set: { role } });
      }
      const token = signToken({ id: user.id, email: user.email, role, name: user.name });
      return NextResponse.json({ token, user: { id: user.id, name: user.name, email: user.email, role } });
    }

    if (method === 'GET' && route === 'auth/me') {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      return NextResponse.json({ user: u });
    }

    // =============== AI CHAT ===============
    if (method === 'POST' && route === 'ai/chat') {
      const { messages } = await req.json();
      if (!Array.isArray(messages)) return NextResponse.json({ error: 'invalid messages' }, { status: 400 });
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages.slice(-12).map((m) => ({ role: m.role, content: m.content }))],
        temperature: 0.75,
        max_tokens: 500,
      });
      const reply = completion.choices?.[0]?.message?.content || 'Apologies.';
      await db.collection('ai_conversations').insertOne({ id: uuidv4(), messages, reply, createdAt: new Date() });
      return NextResponse.json({ reply });
    }

    // =============== FORM SUBMISSIONS ===============
    const formMap = {
      'forms/partnership': { type: 'partnership', subject: 'New School Partnership Inquiry', heading: 'School Partnership Inquiry' },
      'forms/career': { type: 'career', subject: 'New Career Application', heading: 'Career Application' },
      'forms/contact': { type: 'contact', subject: 'New Contact Message', heading: 'Contact Message' },
    };
    if (method === 'POST' && formMap[route]) {
      const cfg = formMap[route];
      const body = await req.json();
      const doc = { id: uuidv4(), type: cfg.type, data: body, status: 'new', createdAt: new Date() };
      await db.collection('form_submissions').insertOne(doc);
      // Send email notification
      const rows = Object.entries(body).map(([k, v]) => [k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()), v]);
      const html = brandTemplate({ heading: cfg.heading, subheading: cfg.subject.toUpperCase(), rows, footerNote: 'Submitted via the MØMÉ website. Reply directly to this email to respond to the sender.' });
      sendEmail({ to: NOTIFY, subject: `[MØMÉ] ${cfg.subject}`, html, replyTo: body.email }).catch((e) => console.error('Email error:', e));
      return NextResponse.json({ success: true, id: doc.id });
    }

    // =============== ADMIN ===============
    const requireAdmin = () => {
      const u = getUserFromRequest(req);
      if (!u) return { error: 'unauthorized', status: 401 };
      if (u.role !== 'super_admin') return { error: 'forbidden', status: 403 };
      return { user: u };
    };

    if (method === 'GET' && route === 'admin/stats') {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const [users, submissions, conversations] = await Promise.all([
        db.collection('users').countDocuments(),
        db.collection('form_submissions').countDocuments(),
        db.collection('ai_conversations').countDocuments(),
      ]);
      const byType = await db.collection('form_submissions').aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]).toArray();
      return NextResponse.json({ users, submissions, conversations, byType });
    }

    if (method === 'GET' && route === 'admin/submissions') {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const rows = await db.collection('form_submissions').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(200).toArray();
      return NextResponse.json({ items: rows });
    }

    if (method === 'GET' && route === 'admin/users') {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const rows = await db.collection('users').find({}, { projection: { _id: 0, passwordHash: 0 } }).sort({ createdAt: -1 }).limit(500).toArray();
      return NextResponse.json({ items: rows });
    }

    if (method === 'POST' && route === 'admin/users/role') {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const { userId, role } = await req.json();
      if (!['super_admin', 'teacher', 'student'].includes(role)) return NextResponse.json({ error: 'invalid role' }, { status: 400 });
      await db.collection('users').updateOne({ id: userId }, { $set: { role } });
      return NextResponse.json({ success: true });
    }

    if (method === 'GET' && route === 'admin/conversations') {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const rows = await db.collection('ai_conversations').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(100).toArray();
      return NextResponse.json({ items: rows });
    }

    // DELETE endpoints (admin only)
    if (method === 'DELETE' && route.startsWith('admin/submissions/')) {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      const r = await db.collection('form_submissions').deleteOne({ id });
      return NextResponse.json({ success: true, deleted: r.deletedCount });
    }

    if (method === 'DELETE' && route.startsWith('admin/conversations/')) {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      const r = await db.collection('ai_conversations').deleteOne({ id });
      return NextResponse.json({ success: true, deleted: r.deletedCount });
    }

    if (method === 'DELETE' && route === 'admin/conversations') {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const r = await db.collection('ai_conversations').deleteMany({});
      return NextResponse.json({ success: true, deleted: r.deletedCount });
    }

    if (method === 'DELETE' && route.startsWith('admin/users/')) {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      // Prevent deleting yourself
      const me = getUserFromRequest(req);
      const target = await db.collection('users').findOne({ id });
      if (!target) return NextResponse.json({ error: 'user not found' }, { status: 404 });
      if (target.id === me.id) return NextResponse.json({ error: 'cannot delete your own account' }, { status: 400 });
      if (target.email === SUPER_ADMIN) return NextResponse.json({ error: 'cannot delete the founder super admin account' }, { status: 400 });
      const r = await db.collection('users').deleteOne({ id });
      return NextResponse.json({ success: true, deleted: r.deletedCount });
    }

    // FORGOT PASSWORD
    if (method === 'POST' && route === 'auth/forgot-password') {
      const { email } = await req.json();
      if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });
      const lower = email.toLowerCase().trim();
      const user = await db.collection('users').findOne({ email: lower });
      // Always return success to avoid email enumeration
      if (user) {
        const token = uuidv4();
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
        await db.collection('password_resets').insertOne({ token, userId: user.id, email: lower, expiresAt, used: false, createdAt: new Date() });
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
        const resetUrl = `${baseUrl}/reset-password/${token}`;
        const html = brandTemplate({
          heading: 'Reset your password',
          subheading: 'PASSWORD RESET',
          rows: [
            ['Account', user.name],
            ['Email', user.email],
            ['Action', `Click the secure link below to set a new password. This link expires in 1 hour.`],
            ['Reset Link', `<a href="${resetUrl}" style="color:#dc143c;word-break:break-all;">${resetUrl}</a>`],
          ],
          footerNote: 'If you did not request this reset, you can safely ignore this email. Your password will remain unchanged.',
        });
        sendEmail({ to: lower, subject: '[MØMÉ] Password Reset Request', html }).catch((e) => console.error('Reset email error:', e));
      }
      return NextResponse.json({ success: true, message: 'If an account exists, a reset link has been sent.' });
    }

    if (method === 'POST' && route === 'auth/reset-password') {
      const { token, password } = await req.json();
      if (!token || !password) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
      if (password.length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
      const reset = await db.collection('password_resets').findOne({ token, used: false });
      if (!reset) return NextResponse.json({ error: 'Invalid or expired token' }, { status: 400 });
      if (new Date(reset.expiresAt) < new Date()) return NextResponse.json({ error: 'Token has expired. Request a new reset.' }, { status: 400 });
      const passwordHash = await hashPassword(password);
      await db.collection('users').updateOne({ id: reset.userId }, { $set: { passwordHash } });
      await db.collection('password_resets').updateOne({ token }, { $set: { used: true, usedAt: new Date() } });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'not found', route, method }, { status: 404 });
  } catch (e) {
    console.error('API error:', e);
    return NextResponse.json({ error: e.message || 'server error' }, { status: 500 });
  }
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const DELETE = handler;
export const PATCH = handler;
