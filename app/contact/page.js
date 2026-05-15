'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AIAssistant from '@/components/AIAssistant';
import { Phone, Mail, MapPin, Send, Loader2 } from 'lucide-react';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/forms/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (data.success) {
        toast.success('Message received. We will respond with intention.');
        setForm({ name: '', email: '', phone: '', subject: '', message: '' });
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
            <div className="text-xs tracking-[0.4em] text-red-400 mb-6">— CONTACT</div>
            <h1 className="font-serif text-6xl md:text-8xl gradient-text-crimson text-glow leading-[0.95]">Let&apos;s talk.</h1>
            <p className="text-white/65 mt-8 max-w-2xl text-lg leading-relaxed">
              Whether you represent a school, a media house, a possibility or yourself — we listen carefully.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-5">
          <Info icon={Phone} label="Phone" value="+91 9817034041" href="tel:+919817034041" />
          <Info icon={Mail} label="Email" value="themomentis.mome@gmail.com" href="mailto:themomentis.mome@gmail.com" />
          <Info icon={MapPin} label="Headquarters" value="India" />
        </div>
      </section>

      <section className="py-16 px-6">
        <div className="max-w-4xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="glass-strong rounded-3xl p-10 md:p-14 border border-red-500/20 gradient-border relative overflow-hidden">
            <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-red-600/20 rounded-full blur-3xl" />
            <div className="relative">
              <div className="text-xs tracking-[0.4em] text-red-400 mb-4">— SEND A MESSAGE</div>
              <h2 className="font-serif text-4xl md:text-5xl gradient-text-metal mb-8">We respond personally.</h2>
              <form onSubmit={submit} className="grid md:grid-cols-2 gap-4">
                <Field label="Full Name" value={form.name} onChange={(v) => setForm({...form, name: v})} required />
                <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({...form, email: v})} required />
                <Field label="Phone" value={form.phone} onChange={(v) => setForm({...form, phone: v})} />
                <Field label="Subject" value={form.subject} onChange={(v) => setForm({...form, subject: v})} required />
                <div className="md:col-span-2">
                  <Field label="Your Message" textarea value={form.message} onChange={(v) => setForm({...form, message: v})} required />
                </div>
                <button type="submit" disabled={loading} className="md:col-span-2 btn-premium mt-2 px-8 py-4 rounded-full gradient-crimson glow-crimson-sm flex items-center justify-center gap-2 disabled:opacity-50">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Send Message <Send className="w-4 h-4" /></>}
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

function Info({ icon: Icon, label, value, href }) {
  const inner = (
    <div className="p-8 rounded-2xl glass border border-white/5 hover:border-red-500/30 transition group">
      <Icon className="w-7 h-7 text-red-400 mb-4" />
      <div className="text-xs tracking-[0.3em] text-white/50 uppercase mb-1">{label}</div>
      <div className="font-serif text-xl text-white group-hover:text-red-300 transition">{value}</div>
    </div>
  );
  return href ? <a href={href}>{inner}</a> : inner;
}

function Field({ label, value, onChange, type='text', textarea, required }) {
  return (
    <label className="block">
      <span className="text-xs tracking-[0.25em] text-white/50 uppercase">{label}</span>
      {textarea ? (
        <textarea required={required} rows={5} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50" />
      ) : (
        <input required={required} type={type} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50" />
      )}
    </label>
  );
}
