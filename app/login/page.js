'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, ArrowRight } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function Login() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || 'Login failed'); return; }
      localStorage.setItem('mome_token', data.token);
      localStorage.setItem('mome_user', JSON.stringify(data.user));
      if (data.loginBonus && data.loginBonus > 0) {
        toast.success(`Welcome back, ${data.user.name}.   +${data.loginBonus} XP daily login bonus.`, { duration: 5000 });
      } else {
        toast.success(`Welcome back, ${data.user.name}.`);
      }
      const role = data.user.role;
      if (['super_admin', 'admin'].includes(role)) router.push('/admin');
      else if (role === 'expert') router.push('/expert');
      else if (role === 'teacher') router.push('/teacher');
      else router.push('/dashboard');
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
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="glass-strong rounded-3xl p-10 border border-red-500/20 gradient-border">
            <div className="text-xs tracking-[0.4em] text-red-400 mb-4 text-center">— ACCESS—</div>
            <h1 className="font-serif text-4xl gradient-text-metal text-center mb-2">Welcome back.</h1>
            <p className="text-white/55 text-sm text-center mb-8">Sign in to your MØMÉ account.</p>
            <form onSubmit={submit} className="space-y-4">
              <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({...form, email: v})} required />
              <Field label="Password" type="password" value={form.password} onChange={(v) => setForm({...form, password: v})} required />
              <div className="flex justify-end">
                <Link href="/forgot-password" className="text-xs text-red-400 hover:text-red-300">Forgot password?</Link>
              </div>
              <button type="submit" disabled={loading} className="w-full btn-premium px-6 py-3.5 rounded-full gradient-crimson glow-crimson-sm flex items-center justify-center gap-2 disabled:opacity-50">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Sign In <ArrowRight className="w-4 h-4" /></>}
              </button>
            </form>
            <div className="mt-6 text-center text-sm text-white/55">
              New to MØMÉ? <Link href="/signup" className="text-red-400 hover:text-red-300">Create an account</Link>
            </div>
          </motion.div>
        </div>
      </section>
      <Footer />
    </div>
  );
}

function Field({ label, value, onChange, type='text', required }) {
  return (
    <label className="block">
      <span className="text-xs tracking-[0.25em] text-white/50 uppercase">{label}</span>
      <input required={required} type={type} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50" />
    </label>
  );
}
