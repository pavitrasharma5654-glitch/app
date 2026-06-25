'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Upload, Video, Loader2, Trash2, Play, Sparkles, Clock, CheckCircle2, XCircle, AlertTriangle, GraduationCap, Award, MessageSquare, Users, Star, TrendingUp, X } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ChatPanel from '@/components/ChatPanel';

export default function TeacherDashboard() {
  const router = useRouter();
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('queue');
  const [playingId, setPlayingId] = useState(null);
  const [evaluating, setEvaluating] = useState(null);

  useEffect(() => {
    const t = localStorage.getItem('mome_token');
    const u = localStorage.getItem('mome_user');
    if (!t || !u) { router.push('/login'); return; }
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${t}` } })
      .then((r) => {
        if (r.status === 401) {
          localStorage.removeItem('mome_token');
          localStorage.removeItem('mome_user');
          router.push('/login');
          return null;
        }
        return r.json();
      })
      .then((fresh) => {
        if (!fresh) return;
        const stored = JSON.parse(u);
        const merged = { ...stored, ...(fresh.user || {}) };
        // Route by role
        if (['super_admin', 'admin'].includes(merged.role)) { router.replace('/admin'); return; }
        if (merged.role === 'expert') { router.replace('/expert'); return; }
        if (merged.role === 'student') { router.replace('/dashboard'); return; }
        if (merged.role !== 'teacher') { router.replace('/'); return; }
        setToken(t); setUser(merged);
        localStorage.setItem('mome_user', JSON.stringify(merged));
      })
      .catch(() => {
        const stored = JSON.parse(u);
        if (stored.role !== 'teacher') { router.replace('/dashboard'); return; }
        setToken(t); setUser(stored);
      });
  }, [router]);

  const load = async () => {
    if (!token) return;
    try {
      const r = await fetch('/api/videos', { headers: { Authorization: `Bearer ${token}` } });
      const d = await r.json();
      setVideos(d.items || []);
    } catch { /* noop */ }
    finally { setLoading(false); }
  };

  useEffect(() => { if (token) load(); /* eslint-disable-next-line */ }, [token]);

  if (!user) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white">
        <Loader2 className="w-8 h-8 animate-spin text-red-400" />
      </div>
    );
  }

  const studentSubmissions = videos.filter((v) => v.uploaderRole === 'student');
  const myUploads = videos.filter((v) => v.uploaderId === user.id);
  const pendingReview = studentSubmissions.filter((v) => v.status === 'pending' || !v.status);
  const reviewed = studentSubmissions.filter((v) => v.status && v.status !== 'pending');
  const stats = {
    studentsActive: new Set(studentSubmissions.map((v) => v.uploaderId)).size,
    submissions: studentSubmissions.length,
    pending: pendingReview.length,
    reviewed: reviewed.length,
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />

      <section className="pt-32 pb-12 px-6 bg-cinematic noise relative">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-3">— TEACHER COMMAND</div>
            <h1 className="font-serif text-5xl md:text-6xl gradient-text-crimson text-glow">Welcome back, {user.name}.</h1>
            <p className="text-white/55 mt-3 text-lg">Review student submissions, award XP, and stay in touch with your class.</p>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-4 mt-10">
            <StatCard icon={GraduationCap} label="Active Students" value={stats.studentsActive} />
            <StatCard icon={Video} label="Total Submissions" value={stats.submissions} />
            <StatCard icon={Clock} label="Awaiting Review" value={stats.pending} accent="amber" />
            <StatCard icon={CheckCircle2} label="Reviewed" value={stats.reviewed} accent="green" />
          </div>
        </div>
      </section>

      <section className="py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex gap-2 border-b border-white/5 mb-8 overflow-x-auto">
            {[
              { id: 'queue', label: `Review Queue (${pendingReview.length})`, icon: Star },
              { id: 'reviewed', label: `Reviewed (${reviewed.length})`, icon: CheckCircle2 },
              { id: 'mine', label: `My Uploads (${myUploads.length})`, icon: Video },
              { id: 'messages', label: 'Messages', icon: MessageSquare },
            ].map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} className={`px-5 py-3 text-sm whitespace-nowrap flex items-center gap-2 transition border-b-2 ${tab === t.id ? 'border-red-500 text-white' : 'border-transparent text-white/50 hover:text-white/80'}`}>
                <t.icon className="w-4 h-4" /> {t.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-red-400" /></div>
          ) : (
            <>
              {tab === 'queue' && (
                <VideoList items={pendingReview} playingId={playingId} setPlayingId={setPlayingId} onEvaluate={setEvaluating} emptyLabel="No pending submissions. Beautifully done." />
              )}
              {tab === 'reviewed' && (
                <VideoList items={reviewed} playingId={playingId} setPlayingId={setPlayingId} onEvaluate={setEvaluating} showStatus emptyLabel="You haven't reviewed any submissions yet." />
              )}
              {tab === 'mine' && (
                <VideoList items={myUploads} playingId={playingId} setPlayingId={setPlayingId} mineMode emptyLabel="Upload your own resources from the Submit page." />
              )}
              {tab === 'messages' && (
                <ChatPanel token={token} currentUser={user} />
              )}
            </>
          )}
        </div>
      </section>

      {evaluating && (
        <EvaluateStudentModal video={evaluating} token={token} onClose={() => { setEvaluating(null); load(); }} />
      )}

      <Footer />
    </div>
  );
}

function StatCard({ icon: Icon, label, value, accent = 'red' }) {
  const colors = {
    red: 'from-red-950/40 to-transparent text-red-300 border-red-500/20',
    amber: 'from-amber-950/40 to-transparent text-amber-300 border-amber-500/20',
    green: 'from-emerald-950/40 to-transparent text-emerald-300 border-emerald-500/20',
  };
  return (
    <div className={`glass-strong rounded-2xl p-5 border bg-gradient-to-br ${colors[accent]}`}>
      <div className="flex items-center gap-2 text-xs tracking-[0.25em] uppercase text-white/50"><Icon className="w-4 h-4" /> {label}</div>
      <div className="font-serif text-4xl text-white mt-2">{value}</div>
    </div>
  );
}

function VideoList({ items, playingId, setPlayingId, onEvaluate, mineMode = false, showStatus = false, emptyLabel }) {
  if (items.length === 0) {
    return <div className="text-center py-20 text-white/40 text-sm">{emptyLabel}</div>;
  }
  return (
    <div className="grid md:grid-cols-2 gap-5">
      {items.map((v) => (
        <motion.div key={v.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-strong rounded-2xl border border-white/10 overflow-hidden">
          {playingId === v.id ? (
            <video controls autoPlay src={`/api/videos/${v.id}/stream`} className="w-full aspect-video bg-black" />
          ) : (
            <button onClick={() => setPlayingId(v.id)} className="w-full aspect-video bg-gradient-to-br from-red-950/40 to-black relative group flex items-center justify-center">
              <div className="w-16 h-16 rounded-full gradient-crimson flex items-center justify-center glow-crimson-sm group-hover:scale-110 transition">
                <Play className="w-7 h-7 ml-1" />
              </div>
            </button>
          )}
          <div className="p-5">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-xl text-white truncate">{v.title}</h3>
                <p className="text-xs text-white/50 mt-0.5">by <span className="text-red-300">{v.uploaderName}</span> · {v.category} · {new Date(v.createdAt).toLocaleDateString()}</p>
              </div>
              {showStatus && <StatusBadge status={v.status} />}
            </div>
            {v.description && <p className="text-sm text-white/60 line-clamp-2 mb-3">{v.description}</p>}
            {!mineMode && (
              <button onClick={() => onEvaluate(v)} className="w-full px-4 py-2.5 rounded-full gradient-crimson glow-crimson-sm text-sm flex items-center justify-center gap-2">
                <Award className="w-4 h-4" /> Evaluate & Award XP
              </button>
            )}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    approved: { label: 'Approved', icon: CheckCircle2, color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
    rejected: { label: 'Rejected', icon: XCircle, color: 'bg-red-500/15 text-red-300 border-red-500/30' },
    pending: { label: 'Pending', icon: Clock, color: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  };
  const cfg = map[status] || map.pending;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] tracking-[0.2em] uppercase px-2 py-1 rounded-full border shrink-0 ${cfg.color}`}>
      <Icon className="w-3 h-3" /> {cfg.label}
    </span>
  );
}

function EvaluateStudentModal({ video, token, onClose }) {
  const [amount, setAmount] = useState(50);
  const [reason, setReason] = useState('Excellent work, creativity and effort.');
  const [status, setStatus] = useState(video.status || 'pending');
  const [submitting, setSubmitting] = useState(false);

  const presets = [
    { v: 100, label: 'Outstanding', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
    { v: 50, label: 'Great', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
    { v: 25, label: 'Good', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
    { v: 10, label: 'Encouraged', color: 'bg-white/10 text-white/80 border-white/20' },
    { v: -25, label: 'Needs Work', color: 'bg-orange-500/20 text-orange-300 border-orange-500/30' },
    { v: -50, label: 'Penalty', color: 'bg-red-500/20 text-red-300 border-red-500/30' },
  ];

  const submit = async () => {
    setSubmitting(true);
    try {
      if (status !== video.status) {
        await fetch(`/api/admin/videos/${video.id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ status }),
        });
      }
      const amt = parseInt(amount, 10);
      if (amt && amt !== 0) {
        const r = await fetch('/api/admin/xp/award', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ videoId: video.id, amount: amt, reason }),
        });
        if (!r.ok) { const j = await r.json(); toast.error(j.error || 'Failed to award XP'); setSubmitting(false); return; }
      }
      toast.success(`Saved. ${amt > 0 ? `+${amt}` : amt} XP to ${video.uploaderName}.`);
      onClose();
    } catch { toast.error('Network error'); } finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} onClick={(e) => e.stopPropagation()} className="glass-strong rounded-3xl border border-red-500/30 max-w-2xl w-full p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-2">— EVALUATE SUBMISSION</div>
            <h3 className="font-serif text-3xl gradient-text-metal">{video.title}</h3>
            <p className="text-white/55 text-sm mt-1">{video.uploaderName} · {video.category}</p>
          </div>
          <button onClick={onClose} className="p-2 text-white/60 hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        <div className="space-y-5">
          <div>
            <label className="text-xs tracking-[0.25em] text-white/50 uppercase mb-3 block">Status</label>
            <div className="flex gap-2 flex-wrap">
              {['pending', 'approved', 'rejected'].map((s) => (
                <button key={s} onClick={() => setStatus(s)} className={`px-4 py-2 rounded-full text-xs uppercase tracking-[0.2em] transition ${status === s ? 'gradient-crimson text-white' : 'glass border border-white/10 text-white/60 hover:border-red-500/30'}`}>{s}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs tracking-[0.25em] text-white/50 uppercase mb-3 block">Quick XP Presets</label>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
              {presets.map((p) => (
                <button key={p.v} onClick={() => { setAmount(p.v); setReason(`${p.label}: ${p.v > 0 ? 'bonus' : 'penalty'} for "${video.title}"`); }} className={`p-3 rounded-xl border text-xs ${amount === p.v ? p.color + ' ring-2 ring-white/30' : p.color + ' opacity-70 hover:opacity-100'}`}>
                  <div className="font-bold">{p.v > 0 ? `+${p.v}` : p.v}</div>
                  <div className="text-[10px] mt-0.5">{p.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <label className="block md:col-span-1">
              <span className="text-xs tracking-[0.25em] text-white/50 uppercase">XP Amount</span>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50" />
            </label>
            <label className="block md:col-span-2">
              <span className="text-xs tracking-[0.25em] text-white/50 uppercase">Reason / Feedback</span>
              <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50" />
            </label>
          </div>

          <div className="flex gap-3 justify-end pt-2 border-t border-white/5 mt-4">
            <button onClick={onClose} className="px-5 py-2.5 rounded-full glass border border-white/10 text-sm">Cancel</button>
            <button onClick={submit} disabled={submitting} className="px-6 py-2.5 rounded-full gradient-crimson glow-crimson-sm text-sm flex items-center gap-2 disabled:opacity-50">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Award className="w-4 h-4" /> Save Evaluation</>}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
