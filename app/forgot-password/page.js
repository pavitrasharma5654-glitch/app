'use client';
import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, ArrowRight, Mail } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || 'Request failed'); return; }
      setSent(true);
      toast.success('Check your inbox for the reset link.');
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
            {sent ? (
              <div className="text-center">
                <div className="w-16 h-16 rounded-full gradient-crimson mx-auto flex items-center justify-center mb-6 glow-crimson">
                  <Mail className="w-7 h-7 text-white" />
                </div>
                <h1 className="font-serif text-3xl gradient-text-metal mb-3">Check your email.</h1>
                <p className="text-white/60 text-sm leading-relaxed">
                  If an account exists for <span className="text-white">{email}</span>, we have sent a secure reset link. It expires in 1 hour.
                </p>
                <Link href="/login" className="mt-8 inline-block text-red-400 hover:text-red-300 text-sm">Back to login</Link>
              </div>
            ) : (
              <>
                <div className="text-xs tracking-[0.4em] text-red-400 mb-4 text-center">— RECOVERY—</div>
                <h1 className="font-serif text-4xl gradient-text-metal text-center mb-2">Forgot your password?</h1>
                <p className="text-white/55 text-sm text-center mb-8">Enter your email and we will send a reset link.</p>
                <form onSubmit={submit} className="space-y-4">
                  <label className="block">
                    <span className="text-xs tracking-[0.25em] text-white/50 uppercase">Email</span>
                    <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50" />
                  </label>
                  <button type="submit" disabled={loading} className="w-full btn-premium px-6 py-3.5 rounded-full gradient-crimson glow-crimson-sm flex items-center justify-center gap-2 disabled:opacity-50">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Send Reset Link <ArrowRight className="w-4 h-4" /></>}
                  </button>
                </form>
                <div className="mt-6 text-center text-sm text-white/55">
                  Remembered it? <Link href="/login" className="text-red-400 hover:text-red-300">Back to login</Link>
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
