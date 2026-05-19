'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Users, FileText, Sparkles, Loader2, Shield, GraduationCap, User as UserIcon, MessageSquare } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function Admin() {
  const router = useRouter();
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [users, setUsers] = useState([]);
  const [convos, setConvos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('mome_token');
    const u = localStorage.getItem('mome_user');
    if (!t || !u) { router.push('/login'); return; }
    const parsed = JSON.parse(u);
    if (parsed.role !== 'super_admin') { toast.error('Access denied. Super admin only.'); router.push('/'); return; }
    setToken(t); setUser(parsed);
  }, [router]);

  useEffect(() => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch('/api/admin/stats', { headers }).then(r => r.json()),
      fetch('/api/admin/submissions', { headers }).then(r => r.json()),
      fetch('/api/admin/users', { headers }).then(r => r.json()),
      fetch('/api/admin/conversations', { headers }).then(r => r.json()),
    ]).then(([s, sub, us, c]) => {
      setStats(s); setSubmissions(sub.items || []); setUsers(us.items || []); setConvos(c.items || []); setLoading(false);
    }).catch(() => { setLoading(false); toast.error('Failed to load data'); });
  }, [token]);

  const changeRole = async (userId, role) => {
    const res = await fetch('/api/admin/users/role', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ userId, role }) });
    if (res.ok) {
      toast.success('Role updated');
      setUsers(users.map(u => u.id === userId ? { ...u, role } : u));
    } else toast.error('Failed');
  };

  if (!user) return null;

  return (
    <div className="bg-black text-white min-h-screen">
      <Navbar />
      <section className="relative pt-32 pb-12 px-6 bg-cinematic noise">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="px-3 py-1 rounded-full glass border border-red-500/30 flex items-center gap-2">
                <Shield className="w-3 h-3 text-red-400" />
                <span className="text-[10px] tracking-[0.3em] text-red-300">SUPER ADMIN</span>
              </div>
            </div>
            <h1 className="font-serif text-5xl md:text-6xl gradient-text-crimson text-glow">Command Center</h1>
            <p className="text-white/55 mt-2">Welcome back, {user.name}.</p>
          </motion.div>
        </div>
      </section>

      <section className="px-6 pb-20">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="flex items-center justify-center py-32"><Loader2 className="w-8 h-8 animate-spin text-red-400" /></div>
          ) : (
            <>
              {/* Tabs */}
              <div className="flex flex-wrap gap-2 mb-8 border-b border-white/5 pb-4">
                {[
                  { id: 'overview', label: 'Overview', icon: Sparkles },
                  { id: 'submissions', label: `Submissions (${submissions.length})`, icon: FileText },
                  { id: 'users', label: `Users (${users.length})`, icon: Users },
                  { id: 'ai', label: `AI Conversations (${convos.length})`, icon: MessageSquare },
                ].map(t => (
                  <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 rounded-full text-sm flex items-center gap-2 transition ${tab === t.id ? 'gradient-crimson text-white' : 'glass border border-white/10 text-white/70 hover:border-red-500/30'}`}>
                    <t.icon className="w-4 h-4" /> {t.label}
                  </button>
                ))}
              </div>

              {tab === 'overview' && stats && (
                <div className="grid md:grid-cols-4 gap-5">
                  <StatCard icon={Users} label="Total Users" value={stats.users} />
                  <StatCard icon={FileText} label="Form Submissions" value={stats.submissions} />
                  <StatCard icon={MessageSquare} label="AI Conversations" value={stats.conversations} />
                  <StatCard icon={Sparkles} label="Active Roles" value={3} />
                  <div className="md:col-span-4 glass p-8 rounded-2xl border border-white/5">
                    <h3 className="font-serif text-xl mb-4">Submissions by Type</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                      {(stats.byType || []).map((b, i) => (
                        <div key={i} className="p-5 rounded-xl bg-white/5 border border-white/10">
                          <div className="text-xs tracking-[0.2em] text-red-400 uppercase mb-2">{b._id}</div>
                          <div className="font-serif text-4xl gradient-text-metal">{b.count}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'submissions' && (
                <div className="space-y-3">
                  {submissions.length === 0 ? <Empty /> : submissions.map(s => (
                    <div key={s.id} className="glass p-6 rounded-2xl border border-white/5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span className="px-3 py-1 rounded-full text-[10px] tracking-[0.2em] uppercase gradient-crimson text-white">{s.type}</span>
                          <span className="text-white/50 text-xs">{new Date(s.createdAt).toLocaleString()}</span>
                        </div>
                        <span className="text-xs text-white/40">{s.id.slice(0, 8)}</span>
                      </div>
                      <div className="grid md:grid-cols-2 gap-3">
                        {Object.entries(s.data || {}).map(([k, v]) => (
                          <div key={k}>
                            <div className="text-[10px] tracking-[0.2em] text-white/40 uppercase">{k}</div>
                            <div className="text-white/85 text-sm">{String(v || '—')}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'users' && (
                <div className="glass rounded-2xl border border-white/5 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-white/5">
                      <tr className="text-left">
                        <th className="p-4 text-xs tracking-[0.2em] text-white/50 uppercase">User</th>
                        <th className="p-4 text-xs tracking-[0.2em] text-white/50 uppercase">Email</th>
                        <th className="p-4 text-xs tracking-[0.2em] text-white/50 uppercase">Role</th>
                        <th className="p-4 text-xs tracking-[0.2em] text-white/50 uppercase">Joined</th>
                        <th className="p-4"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.length === 0 ? <tr><td colSpan="5" className="p-8"><Empty /></td></tr> : users.map(u => (
                        <tr key={u.id} className="border-t border-white/5">
                          <td className="p-4 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full gradient-crimson flex items-center justify-center text-xs font-bold">{u.name?.[0]?.toUpperCase()}</div>
                            {u.name}
                          </td>
                          <td className="p-4 text-white/70">{u.email}</td>
                          <td className="p-4"><RoleBadge role={u.role} /></td>
                          <td className="p-4 text-white/50 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                          <td className="p-4">
                            <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value)} className="bg-black border border-white/10 rounded-lg px-2 py-1 text-xs">
                              <option value="student">Student</option>
                              <option value="teacher">Teacher</option>
                              <option value="super_admin">Super Admin</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === 'ai' && (
                <div className="space-y-3">
                  {convos.length === 0 ? <Empty /> : convos.map(c => (
                    <div key={c.id} className="glass p-6 rounded-2xl border border-white/5">
                      <div className="text-white/40 text-xs mb-3">{new Date(c.createdAt).toLocaleString()}</div>
                      <div className="space-y-2">
                        {(c.messages || []).slice(-3).map((m, i) => (
                          <div key={i} className={`text-sm ${m.role === 'user' ? 'text-white' : 'text-red-300'}`}>
                            <span className="text-[10px] tracking-[0.2em] uppercase opacity-50 mr-2">{m.role}</span>{m.content}
                          </div>
                        ))}
                        <div className="text-sm text-red-300 border-l-2 border-red-500/40 pl-3 mt-2">
                          <span className="text-[10px] tracking-[0.2em] uppercase opacity-50 mr-2">AI</span>{c.reply}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
      <Footer />
    </div>
  );
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="glass p-6 rounded-2xl border border-white/5 hover:border-red-500/30 transition">
      <div className="flex items-center justify-between mb-3">
        <Icon className="w-5 h-5 text-red-400" />
      </div>
      <div className="font-serif text-4xl gradient-text-metal">{value}</div>
      <div className="text-xs tracking-[0.2em] text-white/50 uppercase mt-1">{label}</div>
    </div>
  );
}

function RoleBadge({ role }) {
  const map = { super_admin: { c: 'gradient-crimson text-white', icon: Shield }, teacher: { c: 'bg-amber-500/20 text-amber-300', icon: GraduationCap }, student: { c: 'bg-white/10 text-white/80', icon: UserIcon } };
  const cfg = map[role] || map.student;
  return <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] tracking-[0.2em] uppercase ${cfg.c}`}><cfg.icon className="w-3 h-3" />{role?.replace('_', ' ')}</span>;
}

function Empty() { return <div className="text-center py-12 text-white/40">No data yet.</div>; }
