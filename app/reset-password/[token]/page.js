'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, ArrowRight, CheckCircle2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function ResetPassword() {
  const router = useRouter();
  const params = useParams();
  const token = params?.token;
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) { toast.error('Passwords do not match'); return; }
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || 'Reset failed'); return; }
      setDone(true);
      toast.success('Password updated. Redirecting to login...');
      setTimeout(() => router.push('/login'), 1800);
    } catch { toast.error('Network error'); }
    finally { setLoading(false); }
  };

  return (
    <div className="bg-black text-white min-h-screen">
      <Navbar />
      <section className="relative pt-32 pb-20 px-6 bg-cinematic noise min-h-screen flex items-center">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-crimson-glow opacity-50" />
        <div className="relative w-full max-w-md mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-strong rounded-3xl p-10 border border-red-500/20 gradient-border">
            {done ? (
              <div className="text-center">
                <div className="w-16 h-16 rounded-full gradient-crimson mx-auto flex items-center justify-center mb-6 glow-crimson">
                  <CheckCircle2 className="w-7 h-7 text-white" />
                </div>
                <h1 className="font-serif text-3xl gradient-text-metal mb-3">Password reset.</h1>
                <p className="text-white/60 text-sm">Redirecting to login...</p>
              </div>
            ) : (
              <>
                <div className="text-xs tracking-[0.4em] text-red-400 mb-4 text-center">— NEW PASSWORD—</div>
                <h1 className="font-serif text-4xl gradient-text-metal text-center mb-2">Set a new password.</h1>
                <p className="text-white/55 text-sm text-center mb-8">Choose something memorable and strong.</p>
                <form onSubmit={submit} className="space-y-4">
                  <Field label="New Password" type="password" value={form.password} onChange={(v) => setForm({...form, password: v})} />
                  <Field label="Confirm Password" type="password" value={form.confirm} onChange={(v) => setForm({...form, confirm: v})} />
                  <button type="submit" disabled={loading} className="w-full btn-premium px-6 py-3.5 rounded-full gradient-crimson glow-crimson-sm flex items-center justify-center gap-2 disabled:opacity-50">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Update Password <ArrowRight className="w-4 h-4" /></>}
                  </button>
                </form>
                <div className="mt-6 text-center text-sm text-white/55">
                  <Link href="/login" className="text-red-400 hover:text-red-300">Back to login</Link>
                </div>
              </>
            )}
          </motion.div>
        </div>
      </section>
      <Footer />
    </div>
  );
}

function Field({ label, value, onChange, type='text' }) {
  return (
    <label className="block">
      <span className="text-xs tracking-[0.25em] text-white/50 uppercase">{label}</span>
      <input required type={type} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50" />
    </label>
  );
}
