'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AIAssistant from '@/components/AIAssistant';
import { Mic, Users, GraduationCap, Sparkles, ArrowRight, Loader2 } from 'lucide-react';

const roles = [
  { icon: GraduationCap, title: 'Educators', desc: 'Visionary teachers who refuse to teach yesterday.' },
  { icon: Users, title: 'Mentors', desc: 'Industry leaders shaping the next generation.' },
  { icon: Mic, title: 'Speakers', desc: 'Storytellers who can ignite an auditorium.' },
  { icon: Sparkles, title: 'Creative Professionals', desc: 'Designers, filmmakers, artists, builders.' },
];

export default function Careers() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'Educator', experience: '', portfolio: '', message: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/forms/career', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (data.success) {
        toast.success('Application received. We review every entry personally.');
        setForm({ name: '', email: '', phone: '', role: 'Educator', experience: '', portfolio: '', message: '' });
      } else toast.error(data.error || 'Submission failed');
    } catch { toast.error('Network error. Try again.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="bg-black text-white min-h-screen">
      <Navbar />
      <section className="relative pt-40 pb-20 px-6 bg-cinematic noise">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative max-w-6xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-6">— CAREERS</div>
            <h1 className="font-serif text-6xl md:text-8xl gradient-text-crimson text-glow leading-[0.95]">Build the future, with us.</h1>
            <p className="text-white/65 mt-8 max-w-2xl text-lg leading-relaxed">
              We are assembling the most extraordinary educators, mentors, speakers and creators on the planet. If you carry rare conviction, MØMÉ is your stage.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto grid md:grid-cols-4 gap-5">
          {roles.map((r, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="p-8 rounded-2xl glass border border-white/5 hover:border-red-500/30 transition"
            >
              <r.icon className="w-7 h-7 text-red-400 mb-4" />
              <h3 className="font-serif text-xl mb-2">{r.title}</h3>
              <p className="text-white/55 text-sm leading-relaxed">{r.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="glass-strong rounded-3xl p-10 md:p-14 border border-red-500/20 gradient-border relative overflow-hidden">
            <div className="absolute -top-32 -left-32 w-96 h-96 bg-red-600/20 rounded-full blur-3xl" />
            <div className="relative">
              <div className="text-xs tracking-[0.4em] text-red-400 mb-4">— APPLY</div>
              <h2 className="font-serif text-4xl md:text-5xl gradient-text-metal mb-8">Tell us who you are.</h2>
              <form onSubmit={submit} className="grid md:grid-cols-2 gap-4">
                <Field label="Full Name" value={form.name} onChange={(v) => setForm({...form, name: v})} required />
                <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({...form, email: v})} required />
                <Field label="Phone" value={form.phone} onChange={(v) => setForm({...form, phone: v})} />
                <label className="block">
                  <span className="text-xs tracking-[0.25em] text-white/50 uppercase">Role</span>
                  <select value={form.role} onChange={(e) => setForm({...form, role: e.target.value})} className="mt-2 w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50">
                    <option>Educator</option><option>Mentor</option><option>Speaker</option><option>Creative Professional</option>
                  </select>
                </label>
                <Field label="Years of Experience" value={form.experience} onChange={(v) => setForm({...form, experience: v})} />
                <Field label="Portfolio / LinkedIn" value={form.portfolio} onChange={(v) => setForm({...form, portfolio: v})} />
                <div className="md:col-span-2">
                  <Field label="Why MØMÉ?" textarea value={form.message} onChange={(v) => setForm({...form, message: v})} />
                </div>
                <button type="submit" disabled={loading} className="md:col-span-2 btn-premium mt-2 px-8 py-4 rounded-full gradient-crimson glow-crimson-sm flex items-center justify-center gap-2 disabled:opacity-50">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Submit Application <ArrowRight className="w-4 h-4" /></>}
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      </section>
      <Footer />
      <AIAssistant />
    </div>
  );
}

function Field({ label, value, onChange, type='text', textarea, required }) {
  return (
    <label className="block">
      <span className="text-xs tracking-[0.25em] text-white/50 uppercase">{label}</span>
      {textarea ? (
        <textarea required={required} rows={4} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50" />
      ) : (
        <input required={required} type={type} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50" />
      )}
    </label>
  );
}
