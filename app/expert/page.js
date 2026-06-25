'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, FileText, ShoppingBag, MessageSquare, Mail, Phone, Building2, User as UserIcon, Calendar, Reply, Check, Trash2, Sparkles, ExternalLink } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ChatPanel from '@/components/ChatPanel';
import MarketplaceManager from '@/components/MarketplaceManager';

export default function ExpertDashboard() {
  const router = useRouter();
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('queries');
  const [submissions, setSubmissions] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading] = useState(true);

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
        if (merged.role === 'student') { router.replace('/dashboard'); return; }
        if (merged.role === 'teacher') { router.replace('/teacher'); return; }
        if (['super_admin', 'admin'].includes(merged.role)) { router.replace('/admin'); return; }
        if (merged.role !== 'expert') { router.replace('/'); return; }
        setToken(t); setUser(merged);
        localStorage.setItem('mome_user', JSON.stringify(merged));
      })
      .catch(() => {
        const stored = JSON.parse(u);
        if (stored.role !== 'expert') { router.replace('/'); return; }
        setToken(t); setUser(stored);
      });
  }, [router]);

  const headers = () => ({ Authorization: `Bearer ${token}` });

  const loadAll = async () => {
    if (!token) return;
    try {
      const [s, r] = await Promise.all([
        fetch('/api/admin/submissions', { headers: headers() }).then((x) => x.json()),
        fetch('/api/admin/redemptions', { headers: headers() }).then((x) => x.json()),
      ]);
      setSubmissions(s.items || []);
      setRedemptions(r.items || []);
    } catch { /* noop */ }
    finally { setLoading(false); }
  };

  useEffect(() => { if (token) loadAll(); /* eslint-disable-next-line */ }, [token]);

  if (!user) {
    return <div className="min-h-screen bg-black flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-red-400" /></div>;
  }

  const newQueries = submissions.filter((s) => s.status === 'new');
  const inProgress = submissions.filter((s) => s.status === 'in_progress');
  const resolved = submissions.filter((s) => s.status === 'resolved');

  const markStatus = async (id, status) => {
    const r = await fetch(`/api/admin/submissions/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...headers() },
      body: JSON.stringify({ status }),
    });
    if (r.ok) { toast.success('Status updated'); loadAll(); }
    else toast.error('Failed');
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />

      <section className="pt-32 pb-12 px-6 bg-cinematic noise relative">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-3">— EXPERT COMMAND</div>
            <h1 className="font-serif text-5xl md:text-6xl gradient-text-crimson text-glow">{user.name}</h1>
            <p className="text-white/55 mt-3 text-lg">Resolve client queries, manage the marketplace, and respond to school partnerships.</p>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-4 mt-10">
            <StatCard icon={Mail} label="New Queries" value={newQueries.length} accent="red" />
            <StatCard icon={Reply} label="In Progress" value={inProgress.length} accent="amber" />
            <StatCard icon={Check} label="Resolved" value={resolved.length} accent="green" />
            <StatCard icon={ShoppingBag} label="Redemptions" value={redemptions.length} />
          </div>
        </div>
      </section>

      <section className="py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex gap-2 border-b border-white/5 mb-8 overflow-x-auto">
            {[
              { id: 'queries', label: `Client Queries (${newQueries.length})`, icon: Mail },
              { id: 'marketplace', label: 'Marketplace', icon: ShoppingBag },
              { id: 'redemptions', label: `Redemptions (${redemptions.length})`, icon: Sparkles },
              { id: 'messages', label: 'Messages', icon: MessageSquare },
            ].map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} className={`px-5 py-3 text-sm whitespace-nowrap flex items-center gap-2 transition border-b-2 ${tab === t.id ? 'border-red-500 text-white' : 'border-transparent text-white/50 hover:text-white/80'}`}>
                <t.icon className="w-4 h-4" /> {t.label}
              </button>
            ))}
          </div>

          {loading ? <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-red-400" /></div> : (
            <>
              {tab === 'queries' && <QueriesPanel submissions={submissions} onStatusChange={markStatus} />}
              {tab === 'marketplace' && <MarketplaceManager token={token} />}
              {tab === 'redemptions' && <RedemptionsPanel token={token} redemptions={redemptions} reload={loadAll} />}
              {tab === 'messages' && <ChatPanel token={token} currentUser={user} />}
            </>
          )}
        </div>
      </section>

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

function QueriesPanel({ submissions, onStatusChange }) {
  const [filter, setFilter] = useState('all');
  if (submissions.length === 0) return <div className="text-center py-20 text-white/40">No client queries yet.</div>;
  const filtered = submissions.filter((s) => filter === 'all' || s.type === filter || s.status === filter);

  const typeBadge = {
    contact: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    partnership: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    career: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  };
  const statusBadge = {
    new: 'bg-red-500/15 text-red-300 border-red-500/30',
    in_progress: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    resolved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  };

  return (
    <div>
      <div className="flex gap-2 mb-6 flex-wrap">
        {['all', 'new', 'in_progress', 'resolved', 'contact', 'partnership', 'career'].map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-full text-xs uppercase tracking-[0.2em] transition ${filter === f ? 'gradient-crimson text-white' : 'glass border border-white/10 text-white/60 hover:border-red-500/30'}`}>
            {f.replace('_', ' ')}
          </button>
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        {filtered.map((s) => (
          <motion.div key={s.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-strong rounded-2xl border border-white/10 p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className={`text-[10px] tracking-[0.2em] uppercase px-2 py-1 rounded-full border ${typeBadge[s.type] || 'bg-white/5 text-white/60 border-white/10'}`}>{s.type}</span>
                <span className={`text-[10px] tracking-[0.2em] uppercase px-2 py-1 rounded-full border ${statusBadge[s.status] || 'bg-white/5 text-white/60 border-white/10'}`}>{s.status || 'new'}</span>
              </div>
              <span className="text-[10px] text-white/40">{new Date(s.createdAt).toLocaleDateString()}</span>
            </div>
            <div className="space-y-2 text-sm">
              {s.data?.name && <Row icon={UserIcon} label="Name" value={s.data.name} />}
              {s.data?.school && <Row icon={Building2} label="School" value={s.data.school} />}
              {s.data?.email && <Row icon={Mail} label="Email" value={<a href={`mailto:${s.data.email}`} className="text-red-300 hover:text-red-200">{s.data.email}</a>} />}
              {s.data?.phone && <Row icon={Phone} label="Phone" value={<a href={`tel:${s.data.phone}`} className="text-red-300 hover:text-red-200">{s.data.phone}</a>} />}
              {s.data?.message && (
                <div className="mt-2 bg-black/30 rounded-lg p-3 border border-white/5 text-white/70 text-sm whitespace-pre-wrap">{s.data.message}</div>
              )}
              {s.data?.role && <Row icon={UserIcon} label="Role" value={s.data.role} />}
              {s.data?.experience && <Row icon={Calendar} label="Experience" value={s.data.experience} />}
            </div>
            <div className="flex gap-2 mt-4 pt-3 border-t border-white/5">
              {s.data?.email && (
                <a href={`mailto:${s.data.email}?subject=Re: Your MØMÉ inquiry&body=Hi ${s.data.name || 'there'},%0A%0AThank you for reaching out to MØMÉ.%0A%0A`} className="px-3 py-1.5 rounded-full glass border border-red-500/30 text-red-300 hover:bg-red-500/10 text-xs flex items-center gap-1.5">
                  <Reply className="w-3.5 h-3.5" /> Reply
                </a>
              )}
              {s.status !== 'in_progress' && (
                <button onClick={() => onStatusChange(s.id, 'in_progress')} className="px-3 py-1.5 rounded-full glass border border-amber-500/30 text-amber-300 hover:bg-amber-500/10 text-xs">Mark In Progress</button>
              )}
              {s.status !== 'resolved' && (
                <button onClick={() => onStatusChange(s.id, 'resolved')} className="px-3 py-1.5 rounded-full glass border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10 text-xs flex items-center gap-1.5"><Check className="w-3.5 h-3.5" /> Resolve</button>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <Icon className="w-3.5 h-3.5 text-white/40 shrink-0" />
      <span className="text-white/50 text-xs uppercase tracking-[0.15em]">{label}:</span>
      <span className="text-white/85 truncate">{value}</span>
    </div>
  );
}

function RedemptionsPanel({ token, redemptions, reload }) {
  if (redemptions.length === 0) return <div className="text-center py-20 text-white/40">No XP redemptions yet.</div>;
  const updateStatus = async (id, status) => {
    const r = await fetch(`/api/admin/redemptions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    if (r.ok) { toast.success('Updated'); reload(); }
    else toast.error('Failed');
  };

  return (
    <div className="grid md:grid-cols-2 gap-4">
      {redemptions.map((r) => (
        <div key={r.id} className="glass-strong rounded-2xl border border-white/10 p-5">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h3 className="font-serif text-xl">{r.productName}</h3>
              <p className="text-xs text-white/50">{r.userName} · {r.userEmail}</p>
            </div>
            <span className={`text-[10px] tracking-[0.2em] uppercase px-2 py-1 rounded-full border ${r.status === 'fulfilled' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : r.status === 'cancelled' ? 'bg-white/5 text-white/40 border-white/10' : 'bg-amber-500/15 text-amber-300 border-amber-500/30'}`}>{r.status}</span>
          </div>
          <div className="grid grid-cols-3 gap-3 my-4 text-center">
            <div><div className="text-[10px] uppercase text-white/40 tracking-[0.2em]">MRP</div><div className="font-serif text-lg text-white/80 line-through">₹{r.mrp}</div></div>
            <div><div className="text-[10px] uppercase text-red-300 tracking-[0.2em]">-{r.discountPercent}%</div><div className="font-serif text-lg gradient-text-crimson">{r.xpSpent} XP</div></div>
            <div><div className="text-[10px] uppercase text-white/40 tracking-[0.2em]">Final</div><div className="font-serif text-lg text-emerald-300">₹{r.finalPrice}</div></div>
          </div>
          <div className="flex items-center justify-between bg-black/30 rounded-lg px-3 py-2 mb-3">
            <span className="text-[10px] tracking-[0.25em] text-white/40 uppercase">Voucher</span>
            <code className="text-red-300 font-mono text-sm">{r.code}</code>
          </div>
          {r.status === 'pending' && (
            <div className="flex gap-2">
              <button onClick={() => updateStatus(r.id, 'fulfilled')} className="flex-1 px-3 py-2 rounded-full glass border border-emerald-500/30 text-emerald-300 text-xs">Mark Fulfilled</button>
              <button onClick={() => updateStatus(r.id, 'cancelled')} className="flex-1 px-3 py-2 rounded-full glass border border-white/10 text-white/60 text-xs">Cancel</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
