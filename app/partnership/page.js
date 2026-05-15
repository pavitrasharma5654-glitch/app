'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AIAssistant from '@/components/AIAssistant';
import { Building2, Users, Trophy, BookOpen, Sparkles, ArrowRight, Loader2 } from 'lucide-react';

const benefits = [
  { icon: Building2, title: 'Institutional Branding', desc: 'Position your school as a future-ready, world-class institution.' },
  { icon: Users, title: 'Student Transformation', desc: 'Tangible growth in confidence, communication and creativity.' },
  { icon: Trophy, title: 'Measurable Impact', desc: 'Dashboards, certifications and analytics for parents and boards.' },
  { icon: BookOpen, title: 'Workshops &amp; Curriculum', desc: 'Co-curated FSME modules tailored to your school&apos;s ethos.' },
  { icon: Sparkles, title: 'Modern Learning OS', desc: 'A premium platform connecting students, teachers, parents and admin.' },
  { icon: Building2, title: 'Branded Portal', desc: 'A white-glove digital experience reflecting your institution.' },
];

export default function Partnership() {
  const [form, setForm] = useState({ school: '', name: '', role: '', email: '', phone: '', students: '', message: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/forms/partnership', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (data.success) {
        toast.success('Partnership inquiry submitted. Our institutional team will reach out shortly.');
        setForm({ school: '', name: '', role: '', email: '', phone: '', students: '', message: '' });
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
            <div className="text-xs tracking-[0.4em] text-red-400 mb-6">— SCHOOL PARTNERSHIPS</div>
            <h1 className="font-serif text-5xl md:text-7xl gradient-text-crimson text-glow leading-[0.95] max-w-4xl">
              Where institutions become <span className="italic">legacies.</span>
            </h1>
            <p className="text-white/65 mt-8 max-w-2xl text-lg leading-relaxed">
              Partner with MØMÉ to bring the FSME ecosystem to your students. A premium, end-to-end transformation engineered for the modern school.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-5">
          {benefits.map((b, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
              className="p-8 rounded-2xl glass border border-white/5 hover:border-red-500/30 transition hover:-translate-y-1"
            >
              <b.icon className="w-7 h-7 text-red-400 mb-4" />
              <h3 className="font-serif text-xl mb-2">{b.title}</h3>
              <p className="text-white/55 text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: b.desc }} />
            </motion.div>
          ))}
        </div>
      </section>

      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="glass-strong rounded-3xl p-10 md:p-14 border border-red-500/20 gradient-border relative overflow-hidden">
            <div className="absolute -top-32 -right-32 w-96 h-96 bg-red-600/20 rounded-full blur-3xl" />
            <div className="relative">
              <div className="text-xs tracking-[0.4em] text-red-400 mb-4">— INSTITUTIONAL INQUIRY</div>
              <h2 className="font-serif text-4xl md:text-5xl gradient-text-metal mb-8">Begin the partnership conversation.</h2>
              <form onSubmit={submit} className="grid md:grid-cols-2 gap-4">
                <Field label="School / Institution" value={form.school} onChange={(v) => setForm({...form, school: v})} required />
                <Field label="Your Name" value={form.name} onChange={(v) => setForm({...form, name: v})} required />
                <Field label="Role / Designation" value={form.role} onChange={(v) => setForm({...form, role: v})} />
                <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({...form, email: v})} required />
                <Field label="Phone" value={form.phone} onChange={(v) => setForm({...form, phone: v})} />
                <Field label="Number of Students" value={form.students} onChange={(v) => setForm({...form, students: v})} />
                <div className="md:col-span-2">
                  <Field label="Your Vision For Partnership" textarea value={form.message} onChange={(v) => setForm({...form, message: v})} />
                </div>
                <button type="submit" disabled={loading} className="md:col-span-2 btn-premium mt-2 px-8 py-4 rounded-full gradient-crimson glow-crimson-sm flex items-center justify-center gap-2 disabled:opacity-50">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Submit Inquiry <ArrowRight className="w-4 h-4" /></>}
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
        <textarea required={required} rows={4} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-red-500/50 transition" />
      ) : (
        <input required={required} type={type} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50 transition" />
      )}
    </label>
  );
}
