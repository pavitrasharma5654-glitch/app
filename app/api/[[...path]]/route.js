import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { v4 as uuidv4 } from 'uuid';
import OpenAI from 'openai';
import { sendEmail, brandTemplate } from '@/lib/email';
import { signToken, hashPassword, comparePassword, getUserFromRequest } from '@/lib/auth';
import { saveVideoFile, deleteVideoFile, streamVideo } from '@/lib/storage';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, baseURL: process.env.OPENAI_BASE_URL });

const SYSTEM_PROMPT = `You are the MØMÉ Concierge — a futuristic, elegant, intelligent, professional and cinematic AI assistant for MØMÉ (Mother Of Modern Education) and its flagship FSME program (Future Skills and Modern Education).

ABOUT MØMÉ: A futuristic educational ecosystem reshaping how generations learn. Vision: transform education into a future-focused ecosystem combining creativity, entrepreneurship, communication, leadership, AI awareness, innovation, confidence, personality development, and future readiness.

ABOUT FSME: The flagship program covering 10 pillars: Public Speaking, Entrepreneurship, Leadership, AI and Technology Awareness, Personality Development, Creative Intelligence, Innovation Mindset, Confidence Building, Real-World Learning, Communication Mastery.

PRICING: Starts from ₹1000 per month. Plans: Foundation (₹1000/mo), Accelerator (₹2500/mo), Institutional (Custom for schools).

FOUNDER: Pavitra Sharma (male, he/him) — actor, author, entrepreneur, visionary. Always refer to the founder as "he" or "him" — never "she" or "her". The founder is a male leader; use masculine pronouns exclusively when speaking about Pavitra Sharma.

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

    const STAFF_ROLES = ['super_admin', 'admin', 'expert'];
    const TEACHER_OR_STAFF = ['super_admin', 'admin', 'expert', 'teacher'];
    const requireUser = () => {
      const u = getUserFromRequest(req);
      if (!u) return { error: 'unauthorized', status: 401 };
      return { user: u };
    };
    const requireStaff = () => {
      const u = getUserFromRequest(req);
      if (!u) return { error: 'unauthorized', status: 401 };
      if (!STAFF_ROLES.includes(u.role)) return { error: 'forbidden', status: 403 };
      return { user: u };
    };
    const requireTeacherOrStaff = () => {
      const u = getUserFromRequest(req);
      if (!u) return { error: 'unauthorized', status: 401 };
      if (!TEACHER_OR_STAFF.includes(u.role)) return { error: 'forbidden', status: 403 };
      return { user: u };
    };
    const logXp = async (userId, amount, reason, extra = {}) => {
      await db.collection('users').updateOne({ id: userId }, { $inc: { xp: amount } });
      await db.collection('xp_events').insertOne({
        id: uuidv4(), userId, amount, reason, ...extra, createdAt: new Date(),
      });
    };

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
      // Daily login XP bonus: +50 XP once per calendar day (STUDENTS ONLY)
      let loginBonus = 0;
      if (role === 'student') {
        const today = new Date().toISOString().slice(0, 10);
        if (user.lastLoginXpDate !== today) {
          loginBonus = 50;
          await db.collection('users').updateOne({ id: user.id }, { $inc: { xp: 50 }, $set: { lastLoginXpDate: today } });
          await db.collection('xp_events').insertOne({ id: uuidv4(), userId: user.id, amount: 50, reason: 'Daily login bonus', kind: 'login', createdAt: new Date() });
        }
      }
      const token = signToken({ id: user.id, email: user.email, role, name: user.name });
      return NextResponse.json({ token, user: { id: user.id, name: user.name, email: user.email, role }, loginBonus });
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
      // Pull all experts so the query is routed to them for resolution.
      const experts = await db.collection('users').find({ role: 'expert' }, { projection: { email: 1, _id: 0 } }).toArray();
      const expertEmails = experts.map((e) => e.email).filter(Boolean);
      // Send email notification (To: notification mailbox + experts; ReplyTo: submitter)
      const rows = Object.entries(body).map(([k, v]) => [k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()), v]);
      const html = brandTemplate({ heading: cfg.heading, subheading: cfg.subject.toUpperCase(), rows, footerNote: 'Submitted via the MØMÉ website. Reply directly to this email to respond to the sender. Forwarded to all assigned experts for follow-up.' });
      const recipients = [NOTIFY, ...expertEmails].filter(Boolean).join(', ');
      sendEmail({ to: recipients, subject: `[MØMÉ] ${cfg.subject}`, html, replyTo: body.email }).catch((e) => console.error('Email error:', e));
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
      const guard = requireStaff();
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
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const rows = await db.collection('form_submissions').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(200).toArray();
      return NextResponse.json({ items: rows });
    }

    if (method === 'GET' && route === 'admin/users') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const rows = await db.collection('users').find({}, { projection: { _id: 0, passwordHash: 0 } }).sort({ createdAt: -1 }).limit(500).toArray();
      return NextResponse.json({ items: rows });
    }

    if (method === 'POST' && route === 'admin/users/role') {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const { userId, role } = await req.json();
      if (!['super_admin', 'admin', 'expert', 'teacher', 'student'].includes(role)) return NextResponse.json({ error: 'invalid role' }, { status: 400 });
      await db.collection('users').updateOne({ id: userId }, { $set: { role } });
      return NextResponse.json({ success: true });
    }

    // Create user (staff: super_admin/admin/expert) - directly create staff/student accounts
    if (method === 'POST' && route === 'admin/users') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const { name, email, password, role } = await req.json();
      if (!name || !email || !password || !role) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
      if (password.length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
      if (!['super_admin', 'admin', 'expert', 'teacher', 'student'].includes(role)) return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
      // Only super_admin can create other super_admin or admin accounts
      if (['super_admin', 'admin'].includes(role) && guard.user.role !== 'super_admin') {
        return NextResponse.json({ error: 'Only super_admin can create admin or super_admin accounts.' }, { status: 403 });
      }
      const lower = email.toLowerCase().trim();
      const existing = await db.collection('users').findOne({ email: lower });
      if (existing) return NextResponse.json({ error: 'An account with this email already exists' }, { status: 400 });
      const passwordHash = await hashPassword(password);
      const newUser = { id: uuidv4(), name, email: lower, passwordHash, role, createdAt: new Date(), createdBy: guard.user.id };
      await db.collection('users').insertOne(newUser);
      // Send welcome email with credentials
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || '';
      const html = brandTemplate({
        heading: 'Welcome to MØMÉ',
        subheading: 'ACCOUNT CREATED',
        rows: [
          ['Name', name],
          ['Email', lower],
          ['Role', role.replace('_', ' ').toUpperCase()],
          ['Login URL', `<a href="${baseUrl}/login" style="color:#dc143c;">${baseUrl}/login</a>`],
          ['Temporary Password', `<code style="background:#1f1f1f;padding:4px 8px;border-radius:4px;color:#fff;">${password}</code>`],
        ],
        footerNote: 'Please log in and change your password immediately via the Forgot Password link.',
      });
      sendEmail({ to: lower, subject: '[MØMÉ] Your account has been created', html }).catch((e) => console.error('Welcome email error:', e));
      return NextResponse.json({ success: true, user: { id: newUser.id, name, email: lower, role, createdAt: newUser.createdAt } });
    }

    // =============== SITE CONTENT (FSME Curriculum) ===============
    // Generic page content - public read
    if (method === 'GET' && route.startsWith('site-content/')) {
      const key = route.slice('site-content/'.length);
      if (!key) return NextResponse.json({ error: 'key required' }, { status: 400 });
      const doc = await db.collection('site_content').findOne({ key }, { projection: { _id: 0 } });
      return NextResponse.json({ content: doc?.content || null });
    }
    // Generic page content - staff write
    if (method === 'PUT' && route.startsWith('admin/site-content/')) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const key = route.slice('admin/site-content/'.length);
      if (!key) return NextResponse.json({ error: 'key required' }, { status: 400 });
      const body = await req.json();
      await db.collection('site_content').updateOne(
        { key },
        { $set: { key, content: body.content, updatedAt: new Date(), updatedBy: guard.user.id } },
        { upsert: true }
      );
      return NextResponse.json({ success: true });
    }

    // =============== FOUNDER PHOTO (stored in MongoDB for persistence across redeploys) ===============
    if (method === 'POST' && route === 'admin/founder-photo') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const formData = await req.formData();
      const file = formData.get('file');
      if (!file || typeof file === 'string') return NextResponse.json({ error: 'No file' }, { status: 400 });
      if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: 'Max 10MB' }, { status: 400 });
      const buf = Buffer.from(await file.arrayBuffer());
      const ext = (file.name?.split('.').pop() || 'png').toLowerCase();
      const contentType = file.type || (ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png');
      // Persist to MongoDB as a Binary blob so it survives container redeploys.
      await db.collection('site_content').updateOne(
        { key: 'founder_photo' },
        { $set: {
            key: 'founder_photo',
            content: { ext, contentType, size: buf.length, updatedAt: new Date() },
            binary: buf, // MongoDB stores this as BSON Binary automatically
            updatedAt: new Date(),
            updatedBy: guard.user.id,
          } },
        { upsert: true }
      );
      // Also write a filesystem copy as a warm cache (best-effort, non-fatal).
      try {
        const fs = await import('fs');
        const path = await import('path');
        const dir = path.join(process.cwd(), 'uploads', 'images');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, `founder.${ext}`), buf);
      } catch { /* non-fatal */ }
      return NextResponse.json({ success: true, url: `/api/founder-photo?t=${Date.now()}` });
    }

    if (method === 'GET' && route === 'founder-photo') {
      // Primary: read from MongoDB (persists across container redeploys)
      const doc = await db.collection('site_content').findOne({ key: 'founder_photo' });
      if (doc?.binary) {
        // Handle both raw Buffer and BSON Binary (has .buffer property)
        const raw = doc.binary.buffer ? Buffer.from(doc.binary.buffer) : Buffer.from(doc.binary);
        const ct = doc.content?.contentType || 'image/png';
        return new Response(raw, {
          status: 200,
          headers: { 'Content-Type': ct, 'Cache-Control': 'public, max-age=300' },
        });
      }
      // Fallback: legacy filesystem cache (only useful before first Mongo save)
      const fs = await import('fs');
      const path = await import('path');
      const filename = doc?.content?.filename || 'founder.png';
      const candidates = [
        path.join(process.cwd(), 'uploads', 'images', filename),
        path.join(process.cwd(), 'uploads', filename),
        path.join(process.cwd(), 'public', 'images', 'founder.png'),
      ];
      for (const filepath of candidates) {
        if (fs.existsSync(filepath)) {
          const buf = fs.readFileSync(filepath);
          const ext = filepath.split('.').pop().toLowerCase();
          const ct = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png';
          return new Response(buf, { status: 200, headers: { 'Content-Type': ct, 'Cache-Control': 'public, max-age=300' } });
        }
      }
      return NextResponse.json({ error: 'not found' }, { status: 404 });
    }

    // =============== XP / LEVELS ===============
    // Get my XP + level
    if (method === 'GET' && route === 'me/xp') {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      const me = await db.collection('users').findOne({ id: u.id });
      const xp = me?.xp || 0;
      const level = Math.floor(Math.sqrt(xp / 100)) + 1;
      const nextLevelXp = level * level * 100;
      const prevLevelXp = (level - 1) * (level - 1) * 100;
      const progress = Math.max(0, Math.min(100, ((xp - prevLevelXp) / (nextLevelXp - prevLevelXp)) * 100));
      const events = await db.collection('xp_events').find({ userId: u.id }, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(20).toArray();
      return NextResponse.json({ xp, level, nextLevelXp, prevLevelXp, progress: Math.round(progress), events });
    }

    // Award XP (staff or teacher) - to user or video. Supports negative (penalty).
    if (method === 'POST' && route === 'admin/xp/award') {
      const guard = requireTeacherOrStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const { userId, videoId, groupId, amount, reason, criteria } = await req.json();
      const amt = parseInt(amount, 10);
      if (isNaN(amt) || amt === 0 || amt < -10000 || amt > 10000) return NextResponse.json({ error: 'amount must be -10000..10000 and not 0' }, { status: 400 });

      // Group-wide award/penalty
      if (groupId) {
        const g = await db.collection('groups').findOne({ id: groupId });
        if (!g) return NextResponse.json({ error: 'group not found' }, { status: 404 });
        // Only award to student members
        const memberDocs = await db.collection('users').find({ id: { $in: g.members } }, { projection: { id: 1, role: 1, _id: 0 } }).toArray();
        const studentMembers = memberDocs.filter(m => m.role === 'student').map(m => m.id);
        for (const mid of studentMembers) {
          await logXp(mid, amt, reason || (amt > 0 ? 'Group bonus' : 'Group penalty'), { groupId, awardedBy: guard.user.id, awardedByName: guard.user.name });
        }
        return NextResponse.json({ success: true, members: studentMembers.length, skipped: memberDocs.length - studentMembers.length });
      }

      let targetUserId = userId;
      if (videoId && !targetUserId) {
        const v = await db.collection('videos').findOne({ id: videoId });
        if (!v) return NextResponse.json({ error: 'video not found' }, { status: 404 });
        targetUserId = v.uploaderId;
      }
      if (!targetUserId) return NextResponse.json({ error: 'userId, videoId, or groupId required' }, { status: 400 });
      // Only students can earn or lose XP
      const targetUser = await db.collection('users').findOne({ id: targetUserId }, { projection: { role: 1, _id: 0 } });
      if (!targetUser) return NextResponse.json({ error: 'target user not found' }, { status: 404 });
      if (targetUser.role !== 'student') return NextResponse.json({ error: 'XP can only be awarded to students.' }, { status: 400 });
      await logXp(targetUserId, amt, reason || (amt > 0 ? 'Awarded by staff' : 'Reduced by staff'), { criteria: criteria || {}, videoId: videoId || null, awardedBy: guard.user.id, awardedByName: guard.user.name });
      return NextResponse.json({ success: true });
    }

    // Leaderboard
    if (method === 'GET' && route === 'leaderboard') {
      const url = new URL(req.url);
      const scope = url.searchParams.get('scope') || 'global';
      const school = url.searchParams.get('school');
      const filter = { role: { $in: ['student', 'teacher'] }, xp: { $gt: 0 } };
      if (scope === 'school' && school) filter.school = school;
      const rows = await db.collection('users').find(filter, { projection: { _id: 0, passwordHash: 0, email: 0 } }).sort({ xp: -1 }).limit(50).toArray();
      const enriched = rows.map((r, i) => ({
        rank: i + 1,
        id: r.id, name: r.name, role: r.role, school: r.school, classroom: r.classroom,
        xp: r.xp || 0,
        level: Math.floor(Math.sqrt((r.xp || 0) / 100)) + 1,
      }));
      return NextResponse.json({ items: enriched, scope });
    }

    // Update profile (school, class) - any logged-in user
    if (method === 'PATCH' && route === 'me') {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      const { name, school, classroom } = await req.json();
      const upd = {};
      if (name) upd.name = name;
      if (school !== undefined) upd.school = school;
      if (classroom !== undefined) upd.classroom = classroom;
      await db.collection('users').updateOne({ id: u.id }, { $set: upd });
      return NextResponse.json({ success: true });
    }

    // =============== GROUPS ===============
    // Create group (any teacher/student)
    if (method === 'POST' && route === 'groups') {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      const { name } = await req.json();
      if (!name) return NextResponse.json({ error: 'group name required' }, { status: 400 });
      const existing = await db.collection('users').findOne({ id: u.id, groupId: { $ne: null, $exists: true } });
      if (existing?.groupId) return NextResponse.json({ error: 'Already in a group. Leave first.' }, { status: 400 });
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      const group = { id: uuidv4(), name, code, createdBy: u.id, members: [u.id], createdAt: new Date() };
      await db.collection('groups').insertOne(group);
      await db.collection('users').updateOne({ id: u.id }, { $set: { groupId: group.id } });
      return NextResponse.json({ success: true, group });
    }

    // Join by code
    if (method === 'POST' && route === 'groups/join') {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      const { code } = await req.json();
      const group = await db.collection('groups').findOne({ code: (code || '').toUpperCase() });
      if (!group) return NextResponse.json({ error: 'Invalid code' }, { status: 404 });
      if (group.members.length >= 5) return NextResponse.json({ error: 'Group is full (max 5)' }, { status: 400 });
      if (group.members.includes(u.id)) return NextResponse.json({ error: 'Already in this group' }, { status: 400 });
      await db.collection('groups').updateOne({ id: group.id }, { $push: { members: u.id } });
      await db.collection('users').updateOne({ id: u.id }, { $set: { groupId: group.id } });
      return NextResponse.json({ success: true });
    }

    // Leave my group (allowed ONLY while group has 1 member i.e. solo creator, or if admin unlocked)
    if (method === 'POST' && route === 'groups/leave') {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      const me = await db.collection('users').findOne({ id: u.id });
      if (!me?.groupId) return NextResponse.json({ error: 'Not in a group' }, { status: 400 });
      const group = await db.collection('groups').findOne({ id: me.groupId });
      if (!group) {
        await db.collection('users').updateOne({ id: u.id }, { $unset: { groupId: 1 } });
        return NextResponse.json({ success: true });
      }
      // Lock: once group has 2+ members, requires admin
      if (group.members.length >= 2 && !group.adminUnlocked) {
        return NextResponse.json({ error: 'Group is locked. Ask an admin to remove you.' }, { status: 403 });
      }
      await db.collection('users').updateOne({ id: u.id }, { $unset: { groupId: 1 } });
      await db.collection('groups').updateOne({ id: group.id }, { $pull: { members: u.id } });
      if (group.members.length <= 1) await db.collection('groups').deleteOne({ id: group.id });
      return NextResponse.json({ success: true });
    }

    // My group details
    if (method === 'GET' && route === 'groups/me') {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      const me = await db.collection('users').findOne({ id: u.id });
      if (!me?.groupId) return NextResponse.json({ group: null });
      const group = await db.collection('groups').findOne({ id: me.groupId });
      if (!group) return NextResponse.json({ group: null });
      const members = await db.collection('users').find({ id: { $in: group.members } }, { projection: { _id: 0, passwordHash: 0 } }).toArray();
      const totalXp = members.reduce((s, m) => s + (m.xp || 0), 0);
      return NextResponse.json({ group: { ...group, _id: undefined, members, totalXp } });
    }

    // Groups leaderboard
    if (method === 'GET' && route === 'groups/leaderboard') {
      const groups = await db.collection('groups').find({}, { projection: { _id: 0 } }).toArray();
      const enriched = [];
      for (const g of groups) {
        const members = await db.collection('users').find({ id: { $in: g.members } }, { projection: { _id: 0, xp: 1 } }).toArray();
        const totalXp = members.reduce((s, m) => s + (m.xp || 0), 0);
        enriched.push({ id: g.id, name: g.name, code: g.code, memberCount: g.members.length, totalXp });
      }
      enriched.sort((a, b) => b.totalXp - a.totalXp);
      return NextResponse.json({ items: enriched.slice(0, 50).map((g, i) => ({ ...g, rank: i + 1 })) });
    }

    // =============== ADMIN GROUP MANAGEMENT ===============
    if (method === 'GET' && route === 'admin/groups') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const groups = await db.collection('groups').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
      const enriched = [];
      for (const g of groups) {
        const members = await db.collection('users').find({ id: { $in: g.members } }, { projection: { _id: 0, passwordHash: 0 } }).toArray();
        const totalXp = members.reduce((s, m) => s + (m.xp || 0), 0);
        enriched.push({ ...g, members, totalXp });
      }
      return NextResponse.json({ items: enriched });
    }

    // Add member to a group (staff)
    if (method === 'POST' && route.match(/^admin\/groups\/[^\/]+\/members$/)) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const groupId = route.split('/')[2];
      const { userId } = await req.json();
      const g = await db.collection('groups').findOne({ id: groupId });
      if (!g) return NextResponse.json({ error: 'group not found' }, { status: 404 });
      if (g.members.length >= 5) return NextResponse.json({ error: 'Group is full' }, { status: 400 });
      if (g.members.includes(userId)) return NextResponse.json({ error: 'Already a member' }, { status: 400 });
      // Remove user from any other group first
      const existingUser = await db.collection('users').findOne({ id: userId });
      if (!existingUser) return NextResponse.json({ error: 'user not found' }, { status: 404 });
      if (existingUser.groupId && existingUser.groupId !== groupId) {
        await db.collection('groups').updateOne({ id: existingUser.groupId }, { $pull: { members: userId } });
      }
      await db.collection('groups').updateOne({ id: groupId }, { $push: { members: userId } });
      await db.collection('users').updateOne({ id: userId }, { $set: { groupId } });
      return NextResponse.json({ success: true });
    }

    // Remove member from a group (staff)
    if (method === 'DELETE' && route.match(/^admin\/groups\/[^\/]+\/members\/[^\/]+$/)) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const parts = route.split('/');
      const groupId = parts[2];
      const userId = parts[4];
      await db.collection('groups').updateOne({ id: groupId }, { $pull: { members: userId } });
      await db.collection('users').updateOne({ id: userId }, { $unset: { groupId: 1 } });
      const g = await db.collection('groups').findOne({ id: groupId });
      if (g && g.members.length === 0) await db.collection('groups').deleteOne({ id: groupId });
      return NextResponse.json({ success: true });
    }

    // Rename / unlock a group (staff)
    if (method === 'PATCH' && route.match(/^admin\/groups\/[^\/]+$/)) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const groupId = route.split('/')[2];
      const body = await req.json();
      const upd = {};
      if (typeof body.name === 'string') upd.name = body.name;
      if (typeof body.adminUnlocked === 'boolean') upd.adminUnlocked = body.adminUnlocked;
      await db.collection('groups').updateOne({ id: groupId }, { $set: upd });
      return NextResponse.json({ success: true });
    }

    // Dissolve group (staff)
    if (method === 'DELETE' && route.match(/^admin\/groups\/[^\/]+$/)) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const groupId = route.split('/')[2];
      const g = await db.collection('groups').findOne({ id: groupId });
      if (g) await db.collection('users').updateMany({ id: { $in: g.members || [] } }, { $unset: { groupId: 1 } });
      await db.collection('groups').deleteOne({ id: groupId });
      return NextResponse.json({ success: true });
    }

    // =============== ADMIN CONTENT MANAGER ===============
    // List all site_content keys
    if (method === 'GET' && route === 'admin/site-content') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const rows = await db.collection('site_content').find({}, { projection: { _id: 0 } }).toArray();
      return NextResponse.json({ items: rows });
    }

    if (method === 'GET' && route === 'admin/conversations') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const rows = await db.collection('ai_conversations').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(100).toArray();
      return NextResponse.json({ items: rows });
    }

    // DELETE endpoints (staff only)
    if (method === 'DELETE' && route.startsWith('admin/submissions/')) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      const r = await db.collection('form_submissions').deleteOne({ id });
      return NextResponse.json({ success: true, deleted: r.deletedCount });
    }

    // Update form submission status (new / in_progress / resolved)
    if (method === 'PATCH' && route.match(/^admin\/submissions\/[^\/]+\/status$/)) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      const { status } = await req.json();
      if (!['new', 'in_progress', 'resolved'].includes(status)) return NextResponse.json({ error: 'invalid status' }, { status: 400 });
      await db.collection('form_submissions').updateOne({ id }, { $set: { status, updatedBy: guard.user.name, updatedAt: new Date() } });
      return NextResponse.json({ success: true });
    }

    if (method === 'DELETE' && route.startsWith('admin/conversations/')) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      const r = await db.collection('ai_conversations').deleteOne({ id });
      return NextResponse.json({ success: true, deleted: r.deletedCount });
    }

    if (method === 'DELETE' && route === 'admin/conversations') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const r = await db.collection('ai_conversations').deleteMany({});
      return NextResponse.json({ success: true, deleted: r.deletedCount });
    }

    if (method === 'DELETE' && route.startsWith('admin/users/')) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      // Prevent deleting yourself or super_admin (unless you ARE super_admin)
      const me = getUserFromRequest(req);
      const target = await db.collection('users').findOne({ id });
      if (!target) return NextResponse.json({ error: 'user not found' }, { status: 404 });
      if (target.id === me.id) return NextResponse.json({ error: 'cannot delete your own account' }, { status: 400 });
      if (target.email === SUPER_ADMIN) return NextResponse.json({ error: 'cannot delete the founder super admin account' }, { status: 400 });
      if (target.role === 'super_admin' && me.role !== 'super_admin') return NextResponse.json({ error: 'only the super admin can delete a super admin' }, { status: 403 });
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

    // =============== VIDEOS ===============
    // Upload video - teachers and students only
    if (method === 'POST' && route === 'videos/upload') {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      if (!['teacher', 'student'].includes(u.role)) return NextResponse.json({ error: 'Only teachers and students can upload videos' }, { status: 403 });
      const formData = await req.formData();
      const file = formData.get('file');
      const title = formData.get('title') || 'Untitled';
      const description = formData.get('description') || '';
      const category = formData.get('category') || 'workshop';
      if (!file || typeof file === 'string') return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
      if (file.size > 200 * 1024 * 1024) return NextResponse.json({ error: 'File exceeds 200MB limit' }, { status: 400 });
      const allowed = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'];
      if (file.type && !allowed.includes(file.type)) return NextResponse.json({ error: 'Unsupported video format. Use MP4, WebM, MOV, or MKV.' }, { status: 400 });

      // Compute SHA-256 hash of file BEFORE saving (anti-double-XP)
      const crypto = await import('crypto');
      const fileBuf = Buffer.from(await file.arrayBuffer());
      const fileHash = crypto.createHash('sha256').update(fileBuf).digest('hex');

      // Reject duplicate uploads from the same user
      const dupSelf = await db.collection('videos').findOne({ uploaderId: u.id, fileHash });
      if (dupSelf) return NextResponse.json({ error: 'You have already submitted this exact video. Duplicate submissions are not allowed to prevent XP farming.' }, { status: 409 });
      // Reject if anyone else has submitted the same file (anti-plagiarism)
      const dupAny = await db.collection('videos').findOne({ fileHash });
      if (dupAny) return NextResponse.json({ error: 'This video has already been submitted on the platform.' }, { status: 409 });

      // Save the pre-read buffer rather than re-reading the stream
      const saved = await saveVideoFile(file, fileBuf);
      const doc = {
        id: saved.id,
        filename: saved.filename,
        originalName: saved.originalName,
        title: String(title),
        description: String(description),
        category: String(category),
        size: saved.size,
        contentType: saved.contentType,
        fileHash,
        uploaderId: u.id,
        uploaderName: u.name,
        uploaderEmail: u.email,
        uploaderRole: u.role,
        isShowcase: false,
        status: 'pending', // pending, approved, rejected
        createdAt: new Date(),
      };
      await db.collection('videos').insertOne(doc);

      // Auto-award +5 XP for submitting a video — STUDENTS ONLY
      if (u.role === 'student') {
        try { await logXp(u.id, 5, `Video submission: ${doc.title}`, { kind: 'submission', videoId: doc.id }); } catch (e) { console.error('XP submission error:', e); }
      }

      // Notify team via email
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || '';
      const html = brandTemplate({
        heading: 'New Video Submission',
        subheading: 'VIDEO SUBMITTED',
        rows: [
          ['Title', doc.title],
          ['Category', doc.category],
          ['Description', doc.description || '—'],
          ['Uploaded By', `${u.name} (${u.role})`],
          ['Email', u.email],
          ['Size', `${(saved.size / (1024*1024)).toFixed(2)} MB`],
          ['Review Link', `<a href="${baseUrl}/admin" style="color:#dc143c;">Open Admin Dashboard</a>`],
        ],
        footerNote: 'Login to the MØMÉ admin dashboard to review and showcase this submission.',
      });
      sendEmail({ to: process.env.NOTIFICATION_EMAIL, subject: `[MØMÉ] New Video: ${doc.title}`, html, replyTo: u.email }).catch((e) => console.error('Video email error:', e));

      const { _id, ...rest } = doc;
      return NextResponse.json({ success: true, video: rest });
    }

    // Super admin direct showcase upload - auto-featured, auto-approved
    if (method === 'POST' && route === 'admin/videos/upload') {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const u = guard.user;
      const formData = await req.formData();
      const file = formData.get('file');
      const title = formData.get('title') || 'Featured';
      const description = formData.get('description') || '';
      const category = formData.get('category') || 'scholarship';
      const studentName = formData.get('studentName') || '';
      const schoolName = formData.get('schoolName') || '';
      if (!file || typeof file === 'string') return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
      if (file.size > 200 * 1024 * 1024) return NextResponse.json({ error: 'File exceeds 200MB limit' }, { status: 400 });

      const saved = await saveVideoFile(file);
      const doc = {
        id: saved.id,
        filename: saved.filename,
        originalName: saved.originalName,
        title: String(title),
        description: String(description),
        category: String(category),
        studentName: String(studentName),
        schoolName: String(schoolName),
        size: saved.size,
        contentType: saved.contentType,
        uploaderId: u.id,
        uploaderName: studentName ? String(studentName) : u.name,
        uploaderEmail: u.email,
        uploaderRole: 'super_admin',
        isShowcase: true,
        status: 'approved',
        createdAt: new Date(),
      };
      await db.collection('videos').insertOne(doc);
      const { _id, ...rest } = doc;
      return NextResponse.json({ success: true, video: rest });
    }

    // Stream video (with Range support)
    if (method === 'GET' && route.match(/^videos\/[^\/]+\/stream$/)) {
      const id = route.split('/')[1];
      const v = await db.collection('videos').findOne({ id });
      if (!v) return NextResponse.json({ error: 'not found' }, { status: 404 });

      // Public if isShowcase, else require auth (also support token from query for <video> tag)
      if (!v.isShowcase) {
        let u = getUserFromRequest(req);
        if (!u) {
          const url = new URL(req.url);
          const tok = url.searchParams.get('token');
          if (tok) {
            const { verifyToken } = await import('@/lib/auth');
            u = verifyToken(tok);
          }
        }
        if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
        if (!STAFF_ROLES.includes(u.role) && u.id !== v.uploaderId) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      }

      const range = req.headers.get('range');
      const result = streamVideo(v.filename, range);
      if (!result) return NextResponse.json({ error: 'file not found' }, { status: 404 });

      if (result.partial) {
        return new Response(result.stream, {
          status: 206,
          headers: {
            'Content-Range': `bytes ${result.start}-${result.end}/${result.fileSize}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': String(result.chunkSize),
            'Content-Type': v.contentType || 'video/mp4',
            'Cache-Control': 'no-cache',
          },
        });
      }
      return new Response(result.stream, {
        status: 200,
        headers: {
          'Content-Length': String(result.fileSize),
          'Content-Type': v.contentType || 'video/mp4',
          'Accept-Ranges': 'bytes',
        },
      });
    }

    // List videos - role-based
    if (method === 'GET' && route === 'videos') {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      let filter = {};
      if (u.role === 'student') {
        // students see only their own uploads
        filter = { uploaderId: u.id };
      } else if (u.role === 'teacher') {
        // teachers see their own uploads + all student submissions for review
        filter = { $or: [{ uploaderId: u.id }, { uploaderRole: 'student' }] };
      }
      // Staff see everything
      const rows = await db.collection('videos').find(filter, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(200).toArray();
      return NextResponse.json({ items: rows });
    }

    // Public showcase list (no auth)
    if (method === 'GET' && route === 'videos/showcase') {
      const rows = await db.collection('videos').find({ isShowcase: true }, { projection: { _id: 0, filename: 0, uploaderEmail: 0 } }).sort({ createdAt: -1 }).limit(20).toArray();
      return NextResponse.json({ items: rows });
    }

    // Toggle showcase (super_admin only)
    if (method === 'PATCH' && route.match(/^admin\/videos\/[^\/]+\/showcase$/)) {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      const { isShowcase } = await req.json();
      await db.collection('videos').updateOne({ id }, { $set: { isShowcase: !!isShowcase, status: isShowcase ? 'approved' : 'pending' } });
      return NextResponse.json({ success: true });
    }

    // Update video status (staff)
    if (method === 'PATCH' && route.match(/^admin\/videos\/[^\/]+\/status$/)) {
      const guard = requireTeacherOrStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      const { status } = await req.json();
      if (!['pending', 'approved', 'rejected'].includes(status)) return NextResponse.json({ error: 'invalid status' }, { status: 400 });
      await db.collection('videos').updateOne({ id }, { $set: { status, reviewedBy: guard.user.id, reviewedByName: guard.user.name, reviewedAt: new Date() } });
      return NextResponse.json({ success: true });
    }

    // List all videos (staff)
    if (method === 'GET' && route === 'admin/videos') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const rows = await db.collection('videos').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(500).toArray();
      return NextResponse.json({ items: rows });
    }

    // Delete video (staff)
    if (method === 'DELETE' && route.match(/^admin\/videos\/[^\/]+$/)) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      const v = await db.collection('videos').findOne({ id });
      if (v) {
        // Reverse all XP that was awarded for this video
        const events = await db.collection('xp_events').find({ videoId: id }).toArray();
        const byUser = {};
        for (const e of events) byUser[e.userId] = (byUser[e.userId] || 0) + (e.amount || 0);
        for (const [userId, total] of Object.entries(byUser)) {
          if (total !== 0) await logXp(userId, -total, `Reversal: video "${v.title}" deleted`, { kind: 'reversal', videoId: id, byAdmin: guard.user.id });
        }
        deleteVideoFile(v.filename);
      }
      const r = await db.collection('videos').deleteOne({ id });
      return NextResponse.json({ success: true, deleted: r.deletedCount });
    }

    // Delete own video (uploader)
    if (method === 'DELETE' && route.match(/^videos\/[^\/]+$/)) {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      const id = route.split('/')[1];
      const v = await db.collection('videos').findOne({ id });
      if (!v) return NextResponse.json({ error: 'not found' }, { status: 404 });
      if (v.uploaderId !== u.id && !STAFF_ROLES.includes(u.role)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
      // Reverse XP earned/awarded for this video so users can't farm by re-uploading
      const events = await db.collection('xp_events').find({ videoId: id }).toArray();
      const byUser = {};
      for (const e of events) byUser[e.userId] = (byUser[e.userId] || 0) + (e.amount || 0);
      for (const [userId, total] of Object.entries(byUser)) {
        if (total !== 0) await logXp(userId, -total, `Reversal: video "${v.title}" deleted`, { kind: 'reversal', videoId: id });
      }
      deleteVideoFile(v.filename);
      await db.collection('videos').deleteOne({ id });
      return NextResponse.json({ success: true });
    }

    // =============== PRODUCT IMAGE LIBRARY (stored in MongoDB) ===============
    // Upload a new product image
    if (method === 'POST' && route === 'admin/product-images') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const formData = await req.formData();
      const file = formData.get('file');
      if (!file || typeof file === 'string') return NextResponse.json({ error: 'No file' }, { status: 400 });
      if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: 'Max 5MB per image' }, { status: 400 });
      const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
      if (file.type && !allowed.includes(file.type)) return NextResponse.json({ error: 'Only PNG, JPG, WEBP, GIF images allowed' }, { status: 400 });
      const buf = Buffer.from(await file.arrayBuffer());
      const id = uuidv4();
      const doc = {
        id,
        filename: file.name || `${id}.png`,
        contentType: file.type || 'image/png',
        size: buf.length,
        binary: buf,
        uploadedBy: guard.user.id,
        uploadedByName: guard.user.name,
        createdAt: new Date(),
      };
      await db.collection('product_images').insertOne(doc);
      return NextResponse.json({ success: true, id, url: `/api/product-images/${id}`, filename: doc.filename, size: doc.size, contentType: doc.contentType });
    }

    // List images in the library (staff)
    if (method === 'GET' && route === 'admin/product-images') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const rows = await db.collection('product_images').find({}, { projection: { _id: 0, binary: 0 } }).sort({ createdAt: -1 }).limit(200).toArray();
      const items = rows.map((r) => ({ ...r, url: `/api/product-images/${r.id}` }));
      return NextResponse.json({ items });
    }

    // Delete an image from library (staff)
    if (method === 'DELETE' && route.match(/^admin\/product-images\/[^\/]+$/)) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      const r = await db.collection('product_images').deleteOne({ id });
      return NextResponse.json({ success: true, deleted: r.deletedCount });
    }

    // Serve a product image (public, so it can be shown on the public marketplace)
    if (method === 'GET' && route.match(/^product-images\/[^\/]+$/)) {
      const id = route.split('/')[1];
      const doc = await db.collection('product_images').findOne({ id });
      if (!doc || !doc.binary) return NextResponse.json({ error: 'not found' }, { status: 404 });
      const raw = doc.binary.buffer ? Buffer.from(doc.binary.buffer) : Buffer.from(doc.binary);
      return new Response(raw, {
        status: 200,
        headers: {
          'Content-Type': doc.contentType || 'image/png',
          'Cache-Control': 'public, max-age=86400, immutable',
        },
      });
    }

    // =============== MARKETPLACE ===============
    // Public list of active products
    if (method === 'GET' && route === 'marketplace/products') {
      const rows = await db.collection('products').find({ active: { $ne: false } }, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
      return NextResponse.json({ items: rows });
    }

    // Staff list (incl. inactive)
    if (method === 'GET' && route === 'admin/marketplace') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const rows = await db.collection('products').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
      return NextResponse.json({ items: rows });
    }

    // Create product (staff)
    if (method === 'POST' && route === 'admin/marketplace') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const { name, description, mrp, category, imageUrl, stock } = await req.json();
      if (!name || !mrp) return NextResponse.json({ error: 'name and mrp required' }, { status: 400 });
      const product = {
        id: uuidv4(),
        name: String(name).trim(),
        description: String(description || '').trim(),
        mrp: Number(mrp),
        category: String(category || 'general'),
        imageUrl: String(imageUrl || ''),
        stock: typeof stock === 'number' ? stock : -1,
        active: true,
        createdBy: guard.user.id,
        createdByName: guard.user.name,
        createdAt: new Date(),
      };
      await db.collection('products').insertOne(product);
      const { _id, ...rest } = product;
      return NextResponse.json({ success: true, product: rest });
    }

    // Update product (staff)
    if (method === 'PATCH' && route.match(/^admin\/marketplace\/[^\/]+$/)) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      const body = await req.json();
      const upd = {};
      ['name', 'description', 'category', 'imageUrl'].forEach((k) => { if (typeof body[k] === 'string') upd[k] = body[k]; });
      if (typeof body.mrp === 'number') upd.mrp = body.mrp;
      if (typeof body.stock === 'number') upd.stock = body.stock;
      if (typeof body.active === 'boolean') upd.active = body.active;
      await db.collection('products').updateOne({ id }, { $set: upd });
      return NextResponse.json({ success: true });
    }

    // Delete product (staff)
    if (method === 'DELETE' && route.match(/^admin\/marketplace\/[^\/]+$/)) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      await db.collection('products').deleteOne({ id });
      return NextResponse.json({ success: true });
    }

    // Redeem product (student spends XP for a discount voucher)
    // Body: { productId, xpSpent }
    // Rules: xpSpent ∈ {50,100,150,200,250,300,350}; discount = (xpSpent / 50) * 10
    if (method === 'POST' && route === 'marketplace/redeem') {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      if (u.role !== 'student') return NextResponse.json({ error: 'Only students can redeem XP.' }, { status: 403 });
      const { productId, xpSpent } = await req.json();
      const xp = parseInt(xpSpent, 10);
      const VALID = [50, 100, 150, 200, 250, 300, 350];
      if (!VALID.includes(xp)) return NextResponse.json({ error: 'xpSpent must be one of: ' + VALID.join(', ') }, { status: 400 });
      const product = await db.collection('products').findOne({ id: productId, active: { $ne: false } });
      if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      if (product.stock === 0) return NextResponse.json({ error: 'Out of stock' }, { status: 400 });
      const me = await db.collection('users').findOne({ id: u.id });
      if ((me?.xp || 0) < xp) return NextResponse.json({ error: `You need ${xp} XP. You have ${me?.xp || 0}.` }, { status: 400 });
      const discountPercent = (xp / 50) * 10; // 10..70
      const finalPrice = Math.round(product.mrp * (1 - discountPercent / 100) * 100) / 100;
      const savings = Math.round((product.mrp - finalPrice) * 100) / 100;
      const code = 'MOME-' + Math.random().toString(36).slice(2, 8).toUpperCase();
      // Deduct XP via logXp (negative)
      await logXp(u.id, -xp, `Marketplace redemption: ${product.name} (${discountPercent}% off)`, { kind: 'redeem', productId: product.id });
      // Decrement stock if finite
      if (typeof product.stock === 'number' && product.stock > 0) {
        await db.collection('products').updateOne({ id: product.id }, { $inc: { stock: -1 } });
      }
      const redemption = {
        id: uuidv4(), userId: u.id, userName: u.name, userEmail: u.email,
        productId: product.id, productName: product.name, mrp: product.mrp,
        xpSpent: xp, discountPercent, finalPrice, savings,
        code, status: 'pending', createdAt: new Date(),
      };
      await db.collection('redemptions').insertOne(redemption);
      const { _id, ...rest } = redemption;
      return NextResponse.json({ success: true, redemption: rest });
    }

    // My redemptions
    if (method === 'GET' && route === 'me/redemptions') {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      const rows = await db.collection('redemptions').find({ userId: u.id }, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
      return NextResponse.json({ items: rows });
    }

    // Admin: list all redemptions
    if (method === 'GET' && route === 'admin/redemptions') {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const rows = await db.collection('redemptions').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
      return NextResponse.json({ items: rows });
    }

    // Admin: update redemption status (fulfilled / cancelled)
    if (method === 'PATCH' && route.match(/^admin\/redemptions\/[^\/]+$/)) {
      const guard = requireStaff();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const id = route.split('/')[2];
      const { status } = await req.json();
      if (!['pending', 'fulfilled', 'cancelled'].includes(status)) return NextResponse.json({ error: 'invalid status' }, { status: 400 });
      await db.collection('redemptions').updateOne({ id }, { $set: { status, updatedAt: new Date(), updatedBy: guard.user.name } });
      return NextResponse.json({ success: true });
    }

    // =============== DIRECT MESSAGES (Private Chat) ===============
    // Helper: build thread id from two userIds (deterministic ordering)
    const buildThreadId = (a, b) => [a, b].sort().join('::');
    // Whether two users may DM each other based on roles
    const canDm = (a, b) => {
      // Staff (super_admin/admin/expert) can DM anyone. Teacher <-> student. Student/Teacher <-> staff.
      if (STAFF_ROLES.includes(a.role) || STAFF_ROLES.includes(b.role)) return true;
      if ((a.role === 'teacher' && b.role === 'student') || (a.role === 'student' && b.role === 'teacher')) return true;
      return false;
    };

    // List my contacts (users I can DM)
    if (method === 'GET' && route === 'chats/contacts') {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      let filter;
      if (STAFF_ROLES.includes(u.role)) filter = { id: { $ne: u.id } };
      else if (u.role === 'teacher') filter = { id: { $ne: u.id }, role: { $in: ['student', 'super_admin', 'admin', 'expert'] } };
      else filter = { id: { $ne: u.id }, role: { $in: ['teacher', 'super_admin', 'admin', 'expert'] } };
      const users = await db.collection('users').find(filter, { projection: { _id: 0, passwordHash: 0 } }).toArray();
      // Enrich with last message + unread count
      const enriched = await Promise.all(users.map(async (peer) => {
        const tid = buildThreadId(u.id, peer.id);
        const last = await db.collection('messages').find({ threadId: tid }).sort({ createdAt: -1 }).limit(1).toArray();
        const unread = await db.collection('messages').countDocuments({ threadId: tid, recipientId: u.id, readAt: null });
        return { id: peer.id, name: peer.name, email: peer.email, role: peer.role, lastMessage: last[0] ? { text: last[0].text, createdAt: last[0].createdAt, senderId: last[0].senderId } : null, unread };
      }));
      // Sort by last message recency, then unread first
      enriched.sort((a, b) => {
        if (a.unread && !b.unread) return -1;
        if (!a.unread && b.unread) return 1;
        const at = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt).getTime() : 0;
        const bt = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt).getTime() : 0;
        return bt - at;
      });
      return NextResponse.json({ items: enriched });
    }

    // Fetch a thread (paginated by recency, last 100)
    if (method === 'GET' && route.match(/^chats\/thread\/[^\/]+$/)) {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      const peerId = route.split('/')[2];
      const peer = await db.collection('users').findOne({ id: peerId });
      if (!peer) return NextResponse.json({ error: 'user not found' }, { status: 404 });
      if (!canDm(u, peer)) return NextResponse.json({ error: 'You cannot message this user.' }, { status: 403 });
      const tid = buildThreadId(u.id, peer.id);
      const msgs = await db.collection('messages').find({ threadId: tid }, { projection: { _id: 0 } }).sort({ createdAt: 1 }).limit(200).toArray();
      // Mark messages from peer as read
      await db.collection('messages').updateMany({ threadId: tid, recipientId: u.id, readAt: null }, { $set: { readAt: new Date() } });
      return NextResponse.json({ peer: { id: peer.id, name: peer.name, role: peer.role, email: peer.email }, messages: msgs });
    }

    // Send a message in a thread
    if (method === 'POST' && route.match(/^chats\/thread\/[^\/]+$/)) {
      const u = getUserFromRequest(req);
      if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
      const peerId = route.split('/')[2];
      const peer = await db.collection('users').findOne({ id: peerId });
      if (!peer) return NextResponse.json({ error: 'user not found' }, { status: 404 });
      if (!canDm(u, peer)) return NextResponse.json({ error: 'You cannot message this user.' }, { status: 403 });
      const { text } = await req.json();
      const cleaned = String(text || '').trim().slice(0, 4000);
      if (!cleaned) return NextResponse.json({ error: 'Empty message' }, { status: 400 });
      const tid = buildThreadId(u.id, peer.id);
      const msg = {
        id: uuidv4(),
        threadId: tid,
        senderId: u.id,
        senderName: u.name,
        senderRole: u.role,
        recipientId: peer.id,
        recipientName: peer.name,
        recipientRole: peer.role,
        text: cleaned,
        readAt: null,
        createdAt: new Date(),
      };
      await db.collection('messages').insertOne(msg);
      const { _id, ...rest } = msg;
      return NextResponse.json({ success: true, message: rest });
    }

    // =============== ADMIN CHAT OVERSIGHT (super_admin only) ===============
    // List all threads w/ participants + last message + count
    if (method === 'GET' && route === 'admin/chats') {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      // Aggregate by threadId
      const pipeline = [
        { $sort: { createdAt: -1 } },
        { $group: {
          _id: '$threadId',
          lastMessage: { $first: '$$ROOT' },
          messageCount: { $sum: 1 },
          participants: { $addToSet: { id: '$senderId', name: '$senderName', role: '$senderRole' } },
          participantsB: { $addToSet: { id: '$recipientId', name: '$recipientName', role: '$recipientRole' } },
        }},
        { $sort: { 'lastMessage.createdAt': -1 } },
        { $limit: 200 },
      ];
      const rows = await db.collection('messages').aggregate(pipeline).toArray();
      const items = rows.map((r) => {
        const merged = [...(r.participants || []), ...(r.participantsB || [])];
        const seen = new Set();
        const parts = [];
        for (const p of merged) { if (!seen.has(p.id)) { seen.add(p.id); parts.push(p); } }
        const { _id: _msgId, ...lastMsg } = r.lastMessage || {};
        return { threadId: r._id, participants: parts, messageCount: r.messageCount, lastMessage: lastMsg };
      });
      return NextResponse.json({ items });
    }

    // Get a single thread (super_admin oversight)
    if (method === 'GET' && route.match(/^admin\/chats\/[^\/]+$/)) {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const threadId = decodeURIComponent(route.split('/')[2]);
      const msgs = await db.collection('messages').find({ threadId }, { projection: { _id: 0 } }).sort({ createdAt: 1 }).toArray();
      return NextResponse.json({ threadId, messages: msgs });
    }

    // Delete a thread (admin only)
    if (method === 'DELETE' && route.match(/^admin\/chats\/[^\/]+$/)) {
      const guard = requireAdmin();
      if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });
      const threadId = decodeURIComponent(route.split('/')[2]);
      const r = await db.collection('messages').deleteMany({ threadId });
      return NextResponse.json({ success: true, deleted: r.deletedCount });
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
