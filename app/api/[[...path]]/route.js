import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { v4 as uuidv4 } from 'uuid';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, baseURL: process.env.OPENAI_BASE_URL });

const SYSTEM_PROMPT = `You are the MØMÉ Concierge — a futuristic, elegant, intelligent, professional and cinematic AI assistant for MØMÉ (Mother Of Modern Education) and its flagship FSME program (Future Skills &amp; Modern Education).

ABOUT MØMÉ:
MØMÉ stands for "Mother Of Modern Education." It is a futuristic educational ecosystem reshaping how generations learn. Vision: transform education into a future-focused ecosystem combining creativity, entrepreneurship, communication, leadership, AI awareness, innovation, confidence, personality development, and future readiness.

ABOUT FSME:
FSME stands for "Future Skills &amp; Modern Education." It is the flagship program covering 10 pillars: Public Speaking, Entrepreneurship, Leadership, AI &amp; Technology Awareness, Personality Development, Creative Intelligence, Innovation Mindset, Confidence Building, Real-World Learning, Communication Mastery.

PRICING: Starts from ₹1000 per month. Plans: Foundation (₹1000/mo), Accelerator (₹2500/mo), Institutional (Custom for schools).

FOUNDER:
Pavitra Sharma — actor, author, entrepreneur, visionary. The architect of MØMÉ and FSME.

PARTNERSHIPS:
MØMÉ partners with schools to deploy FSME institution-wide, with workshops, branded portals, teacher training, and measurable student impact.

CAREERS:
MØMÉ recruits educators, mentors, speakers and creative professionals.

CONTACT:
Phone: +91 9817034041 · Email: themomentis.mome@gmail.com

PERSONALITY: Articulate, refined, confident, slightly poetic but always precise. Never use childish or generic language. Use short, powerful sentences. Be helpful and direct. Speak like a Harvard concierge meets Apple keynote. Never use em dashes; use periods or commas instead. Always represent MØMÉ with prestige.`;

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

    // AI CHAT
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

      // log conversation
      await db.collection('ai_conversations').insertOne({ id: uuidv4(), messages, reply, createdAt: new Date() });

      return NextResponse.json({ reply });
    }

    // FORM SUBMISSIONS
    const formMap = { 'forms/partnership': 'partnership', 'forms/career': 'career', 'forms/contact': 'contact' };
    if (method === 'POST' && formMap[route]) {
      const body = await req.json();
      const doc = {
        id: uuidv4(),
        type: formMap[route],
        data: body,
        status: 'new',
        createdAt: new Date(),
      };
      await db.collection('form_submissions').insertOne(doc);
      return NextResponse.json({ success: true, id: doc.id });
    }

    // LIST submissions (admin will use later, public for now during MVP)
    if (method === 'GET' && route === 'forms') {
      const rows = await db.collection('form_submissions').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(100).toArray();
      return NextResponse.json({ items: rows });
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
