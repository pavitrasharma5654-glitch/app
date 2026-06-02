'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Send, Search, ChevronLeft, Loader2, Shield, GraduationCap, User as UserIcon, X } from 'lucide-react';
import { toast } from 'sonner';

const ROLE_BADGE = {
  super_admin: { label: 'Founder', color: 'bg-red-500/20 text-red-300 border-red-500/30', Icon: Shield },
  admin: { label: 'Admin', color: 'bg-red-500/15 text-red-300 border-red-500/20', Icon: Shield },
  expert: { label: 'Expert', color: 'bg-purple-500/15 text-purple-300 border-purple-500/30', Icon: Shield },
  teacher: { label: 'Teacher', color: 'bg-blue-500/15 text-blue-300 border-blue-500/30', Icon: GraduationCap },
  student: { label: 'Student', color: 'bg-white/10 text-white/70 border-white/15', Icon: UserIcon },
};

export default function ChatPanel({ token, currentUser }) {
  const [contacts, setContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [search, setSearch] = useState('');
  const [activePeer, setActivePeer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

  const loadContacts = async () => {
    try {
      const r = await fetch('/api/chats/contacts', { headers: { Authorization: `Bearer ${token}` } });
      const d = await r.json();
      setContacts(d.items || []);
    } catch { /* noop */ }
    finally { setLoadingContacts(false); }
  };

  const loadThread = async (peer) => {
    setActivePeer(peer);
    setMessages([]);
    try {
      const r = await fetch(`/api/chats/thread/${peer.id}`, { headers: { Authorization: `Bearer ${token}` } });
      const d = await r.json();
      setMessages(d.messages || []);
      // Refresh contacts so unread counts update
      loadContacts();
    } catch { /* noop */ }
  };

  const sendMessage = async (e) => {
    e?.preventDefault();
    if (!text.trim() || !activePeer) return;
    setSending(true);
    try {
      const r = await fetch(`/api/chats/thread/${activePeer.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text: text.trim() }),
      });
      const d = await r.json();
      if (r.ok) {
        setMessages((m) => [...m, d.message]);
        setText('');
      } else {
        toast.error(d.error || 'Failed to send');
      }
    } catch { toast.error('Network error'); }
    finally { setSending(false); }
  };

  useEffect(() => { if (token) loadContacts(); /* eslint-disable-next-line */ }, [token]);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, activePeer]);

  // Poll the active thread every 8 seconds for new messages
  useEffect(() => {
    if (!activePeer) return;
    const t = setInterval(async () => {
      try {
        const r = await fetch(`/api/chats/thread/${activePeer.id}`, { headers: { Authorization: `Bearer ${token}` } });
        const d = await r.json();
        setMessages(d.messages || []);
      } catch { /* noop */ }
    }, 8000);
    return () => clearInterval(t);
  }, [activePeer, token]);

  const filtered = contacts.filter((c) => !search || c.name?.toLowerCase().includes(search.toLowerCase()) || c.email?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="glass-strong rounded-3xl border border-red-500/20 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-gradient-to-r from-red-950/30 to-transparent">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full gradient-crimson flex items-center justify-center"><MessageSquare className="w-4 h-4" /></div>
          <div>
            <div className="text-xs tracking-[0.3em] text-red-400">— PRIVATE MESSAGES</div>
            <div className="font-serif text-xl text-white">Conversations</div>
          </div>
        </div>
        <div className="text-[10px] tracking-[0.25em] text-white/40 uppercase">End-to-staff confidential</div>
      </div>

      <div className="grid md:grid-cols-[320px_1fr] min-h-[520px]">
        {/* Contacts sidebar */}
        <div className={`border-r border-white/5 ${activePeer ? 'hidden md:flex' : 'flex'} flex-col`}>
          <div className="p-3 border-b border-white/5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search people..." className="w-full pl-10 pr-3 py-2 bg-white/5 border border-white/10 rounded-full text-sm text-white focus:outline-none focus:border-red-500/40" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loadingContacts ? (
              <div className="flex justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-red-400" /></div>
            ) : filtered.length === 0 ? (
              <div className="px-4 py-10 text-center text-white/40 text-xs">No contacts yet.</div>
            ) : filtered.map((c) => {
              const badge = ROLE_BADGE[c.role] || ROLE_BADGE.student;
              return (
                <button key={c.id} onClick={() => loadThread(c)} className={`w-full text-left px-3 py-3 flex items-center gap-3 border-b border-white/5 hover:bg-red-500/5 transition ${activePeer?.id === c.id ? 'bg-red-500/10' : ''}`}>
                  <div className="w-9 h-9 rounded-full gradient-crimson flex items-center justify-center text-xs font-bold shrink-0">{c.name?.[0]?.toUpperCase() || '?'}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <div className="text-sm text-white truncate">{c.name}</div>
                      {c.unread > 0 && <span className="ml-auto text-[10px] bg-red-500 text-white rounded-full px-1.5 py-0.5">{c.unread}</span>}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={`text-[9px] tracking-[0.2em] uppercase px-1.5 py-0.5 rounded border ${badge.color}`}>{badge.label}</span>
                      {c.lastMessage && <span className="text-[10px] text-white/40 truncate flex-1">{c.lastMessage.senderId === currentUser?.id ? 'You: ' : ''}{c.lastMessage.text}</span>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Thread pane */}
        <div className={`${activePeer ? 'flex' : 'hidden md:flex'} flex-col`}>
          {!activePeer ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-6 text-white/40">
              <MessageSquare className="w-10 h-10 mb-3 text-red-400/40" />
              <div className="font-serif text-2xl text-white/60">Choose a conversation</div>
              <p className="mt-2 text-sm max-w-sm">Pick someone from the left. Messages are private. Only you, the recipient and a super admin (for oversight) can see them.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 px-5 py-3 border-b border-white/5 bg-black/30">
                <button onClick={() => setActivePeer(null)} className="md:hidden p-1.5 rounded-lg hover:bg-white/5"><ChevronLeft className="w-4 h-4" /></button>
                <div className="w-9 h-9 rounded-full gradient-crimson flex items-center justify-center text-xs font-bold">{activePeer.name?.[0]?.toUpperCase()}</div>
                <div className="flex-1">
                  <div className="text-sm text-white">{activePeer.name}</div>
                  <div className="text-[10px] text-white/40 capitalize">{activePeer.role?.replace('_', ' ')} · {activePeer.email}</div>
                </div>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-3 bg-black/20">
                {messages.length === 0 ? (
                  <div className="text-center text-white/40 text-xs py-12">No messages yet. Say hi.</div>
                ) : messages.map((m) => {
                  const mine = m.senderId === currentUser?.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-md ${mine ? 'gradient-crimson text-white rounded-br-sm' : 'glass border border-white/10 text-white/85 rounded-bl-sm'}`}>
                        <div className="whitespace-pre-wrap break-words">{m.text}</div>
                        <div className={`text-[9px] mt-1 ${mine ? 'text-white/60' : 'text-white/40'}`}>{new Date(m.createdAt).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={sendMessage} className="p-3 border-t border-white/5 bg-black/30 flex items-center gap-2">
                <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a private message..." className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-500/40" />
                <button type="submit" disabled={sending || !text.trim()} className="w-10 h-10 rounded-full gradient-crimson glow-crimson-sm flex items-center justify-center disabled:opacity-50">
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
