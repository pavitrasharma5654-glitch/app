'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Send, X, Loader2 } from 'lucide-react';
import { usePathname } from 'next/navigation';

export default function AIAssistant() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Welcome to MØMÉ. I am your AI concierge, refined and intelligent. Ask me anything about MØMÉ, the FSME program, our founder, partnerships, careers, or the future of education.' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  // Hide on admin and auth pages
  const hide = pathname?.startsWith('/admin') || pathname?.startsWith('/dashboard') || pathname === '/login' || pathname === '/signup' || pathname?.startsWith('/forgot-password') || pathname?.startsWith('/reset-password');

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading, open]);

  // Lock body scroll on mobile when open
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (open && window.innerWidth < 640) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: 'user', content: input };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next }),
      });
      const data = await res.json();
      setMessages([...next, { role: 'assistant', content: data.reply || 'Apologies, please try again.' }]);
    } catch {
      setMessages([...next, { role: 'assistant', content: 'Connection paused. Please try again momentarily.' }]);
    } finally {
      setLoading(false);
    }
  };

  if (hide) return null;

  return (
    <>
      {/* Floating button - always visible bottom-right */}
      <button
        onClick={() => setOpen(true)}
        aria-label="Open AI Concierge"
        style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 9998 }}
        className="group"
      >
        <span className="absolute inset-0 rounded-full bg-red-600/60 blur-xl opacity-70 group-hover:opacity-100 transition pulse-glow" />
        <span className="relative inline-flex w-16 h-16 rounded-full gradient-crimson items-center justify-center text-white glow-crimson">
          <Sparkles className="w-7 h-7" />
        </span>
      </button>

      {/* Chat panel - fixed centered on mobile, anchored bottom-right on desktop */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop on mobile only */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
              className="sm:hidden"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              style={{ position: 'fixed', zIndex: 9999 }}
              className="glass-strong rounded-2xl border border-red-500/30 overflow-hidden flex flex-col
                         bottom-4 right-4 left-4 top-4
                         sm:bottom-6 sm:right-6 sm:left-auto sm:top-auto
                         sm:w-[420px] sm:h-[600px] sm:max-h-[80vh]"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-white/5 bg-gradient-to-r from-red-950/40 to-transparent shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full gradient-crimson flex items-center justify-center glow-crimson-sm">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="font-serif text-lg text-white tracking-wide leading-none">MØMÉ Concierge</div>
                    <div className="text-[10px] tracking-[0.25em] text-red-400/80 mt-1 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" /> AI ASSISTANT · ONLINE
                    </div>
                  </div>
                </div>
                <button onClick={() => setOpen(false)} className="text-white/60 hover:text-white p-2" aria-label="Close">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user' ? 'gradient-crimson text-white rounded-br-sm' : 'bg-white/5 border border-white/10 text-white/90 rounded-bl-sm'
                    }`}>
                      {m.content}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10">
                      <Loader2 className="w-4 h-4 animate-spin text-red-400" />
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {/* Input */}
              <div className="p-3 border-t border-white/5 shrink-0">
                <div className="flex gap-2">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && send()}
                    placeholder="Ask the concierge..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-red-500/50"
                  />
                  <button onClick={send} disabled={loading || !input.trim()} className="w-10 h-10 rounded-full gradient-crimson flex items-center justify-center text-white glow-crimson-sm disabled:opacity-50 shrink-0">
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
