'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Send, X, Loader2 } from 'lucide-react';

export default function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Welcome to MØMÉ. I am your AI concierge — refined, intelligent, and at your service. Ask me anything about MØMÉ, the FSME program, our founder, partnerships, careers, or the future of education.' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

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

  return (
    <>
      <motion.button
        onClick={() => setOpen(true)}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 1.5, type: 'spring' }}
        className="fixed bottom-6 right-6 z-40 group"
      >
        <div className="absolute inset-0 rounded-full gradient-crimson blur-xl opacity-60 group-hover:opacity-100 transition pulse-glow" />
        <div className="relative w-16 h-16 rounded-full gradient-crimson flex items-center justify-center text-white glow-crimson">
          <Sparkles className="w-7 h-7" />
        </div>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="fixed bottom-6 right-6 z-50 w-[92vw] max-w-md h-[70vh] max-h-[600px] glass-strong rounded-2xl border border-red-500/20 overflow-hidden flex flex-col gradient-border"
          >
            <div className="flex items-center justify-between p-4 border-b border-white/5 bg-gradient-to-r from-red-950/40 to-transparent">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full gradient-crimson flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="font-serif text-lg text-white tracking-wide">MØMÉ Concierge</div>
                  <div className="text-[10px] tracking-[0.25em] text-red-400/80">AI ASSISTANT · ONLINE</div>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-white/60 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'gradient-crimson text-white rounded-br-sm'
                      : 'bg-white/5 border border-white/10 text-white/90 rounded-bl-sm'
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

            <div className="p-3 border-t border-white/5">
              <div className="flex gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && send()}
                  placeholder="Ask the concierge..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-red-500/50"
                />
                <button onClick={send} disabled={loading} className="w-10 h-10 rounded-full gradient-crimson flex items-center justify-center text-white glow-crimson-sm disabled:opacity-50">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
