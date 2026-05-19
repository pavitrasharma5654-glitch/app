'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Users, FileText, Sparkles, Loader2, Shield, GraduationCap, User as UserIcon, MessageSquare, Trash2, AlertTriangle, Video, Play, Eye, Star } from 'lucide-react';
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
  const [videos, setVideos] = useState([]);
  const [playingId, setPlayingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(null); // { type, id, label, onConfirm }

  useEffect(() => {
    const t = localStorage.getItem('mome_token');
    const u = localStorage.getItem('mome_user');
    if (!t || !u) { router.push('/login'); return; }
    const parsed = JSON.parse(u);
    if (!['super_admin', 'admin', 'expert'].includes(parsed.role)) { toast.error('Access denied. Staff only.'); router.push('/'); return; }
    setToken(t); setUser(parsed);
  }, [router]);

  const headers = () => ({ Authorization: `Bearer ${token}` });

  const loadAll = async () => {
    if (!token) return;
    const [s, sub, us, c, v] = await Promise.all([
      fetch('/api/admin/stats', { headers: headers() }).then(r => r.json()).catch(() => ({})),
      fetch('/api/admin/submissions', { headers: headers() }).then(r => r.json()).catch(() => ({})),
      fetch('/api/admin/users', { headers: headers() }).then(r => r.json()).catch(() => ({})),
      fetch('/api/admin/conversations', { headers: headers() }).then(r => r.json()).catch(() => ({})),
      fetch('/api/admin/videos', { headers: headers() }).then(r => r.json()).catch(() => ({})),
    ]);
    setStats(s); setSubmissions(sub.items || []); setUsers(us.items || []); setConvos(c.items || []); setVideos(v.items || []);
    setLoading(false);
  };

  useEffect(() => { if (token) loadAll(); }, [token]);

  const changeRole = async (userId, role) => {
    const res = await fetch('/api/admin/users/role', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers() }, body: JSON.stringify({ userId, role }) });
    if (res.ok) { toast.success('Role updated'); setUsers(users.map(u => u.id === userId ? { ...u, role } : u)); }
    else toast.error('Failed');
  };

  const doDelete = async (url, onSuccess, label) => {
    const res = await fetch(url, { method: 'DELETE', headers: headers() });
    const data = await res.json();
    if (res.ok) { toast.success(`${label} removed`); onSuccess(); loadAll(); }
    else toast.error(data.error || 'Failed');
  };

  const deleteSubmission = (id) => setConfirm({
    label: 'application',
    detail: 'This submission will be permanently removed.',
    onConfirm: () => doDelete(`/api/admin/submissions/${id}`, () => setSubmissions(submissions.filter(s => s.id !== id)), 'Application'),
  });
  const deleteUser = (id, name) => setConfirm({
    label: `user "${name}"`,
    detail: 'This account will be permanently removed. The user will lose access immediately.',
    onConfirm: () => doDelete(`/api/admin/users/${id}`, () => setUsers(users.filter(u => u.id !== id)), 'User'),
  });
  const deleteConvo = (id) => setConfirm({
    label: 'conversation',
    detail: 'This AI conversation log will be permanently removed.',
    onConfirm: () => doDelete(`/api/admin/conversations/${id}`, () => setConvos(convos.filter(c => c.id !== id)), 'Conversation'),
  });

  const deleteVideoFn = (id) => setConfirm({
    label: 'this video',
    detail: 'The video file and metadata will be permanently removed.',
    onConfirm: () => doDelete(`/api/admin/videos/${id}`, () => setVideos(videos.filter(v => v.id !== id)), 'Video'),
  });

  const toggleShowcase = async (id, newVal) => {
    const res = await fetch(`/api/admin/videos/${id}/showcase`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...headers() }, body: JSON.stringify({ isShowcase: newVal }) });
    if (res.ok) {
      toast.success(newVal ? 'Video featured publicly' : 'Removed from showcase');
      setVideos(videos.map(v => v.id === id ? { ...v, isShowcase: newVal, status: newVal ? 'approved' : v.status } : v));
    } else toast.error('Failed');
  };
  const clearAllConvos = () => setConfirm({
    label: 'ALL conversations',
    detail: `This will permanently delete all ${convos.length} AI conversation logs.`,
    onConfirm: () => doDelete('/api/admin/conversations', () => setConvos([]), 'All conversations'),
  });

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
              <div className="flex flex-wrap gap-2 mb-8 border-b border-white/5 pb-4">
                {[
                  { id: 'overview', label: 'Overview', icon: Sparkles },
                  { id: 'videos', label: `Videos (${videos.length})`, icon: Video },
                  { id: 'submissions', label: `Applications (${submissions.length})`, icon: FileText },
                  { id: 'users', label: `Users (${users.length})`, icon: Users },
                  { id: 'ai', label: `AI Chats (${convos.length})`, icon: MessageSquare },
                ].map(t => (
                  <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 rounded-full text-sm flex items-center gap-2 transition ${tab === t.id ? 'gradient-crimson text-white' : 'glass border border-white/10 text-white/70 hover:border-red-500/30'}`}>
                    <t.icon className="w-4 h-4" /> {t.label}
                  </button>
                ))}
              </div>

              {tab === 'overview' && stats && (
                <div className="grid md:grid-cols-4 gap-5">
                  <StatCard icon={Users} label="Total Users" value={stats.users} />
                  <StatCard icon={FileText} label="Applications" value={stats.submissions} />
                  <StatCard icon={MessageSquare} label="AI Conversations" value={stats.conversations} />
                  <StatCard icon={Sparkles} label="Active Roles" value={3} />
                  <div className="md:col-span-4 glass p-8 rounded-2xl border border-white/5">
                    <h3 className="font-serif text-xl mb-4">Applications by Type</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                      {(stats.byType || []).length === 0 ? <div className="text-white/40 text-sm">No applications yet.</div> : (stats.byType || []).map((b, i) => (
                        <div key={i} className="p-5 rounded-xl bg-white/5 border border-white/10">
                          <div className="text-xs tracking-[0.2em] text-red-400 uppercase mb-2">{b._id}</div>
                          <div className="font-serif text-4xl gradient-text-metal">{b.count}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'videos' && (
                <>
                  {videos.length === 0 ? <Empty /> : (
                    <div className="space-y-4">
                      {videos.map(v => (
                        <div key={v.id} className="glass rounded-2xl border border-white/5 overflow-hidden hover:border-red-500/30 transition">
                          {playingId === v.id && (
                            <video controls autoPlay className="w-full max-h-[500px] bg-black" src={`/api/videos/${v.id}/stream?token=${token}`} />
                          )}
                          <div className="p-5">
                            <div className="flex items-start justify-between gap-4 flex-wrap">
                              <div className="flex-1 min-w-[250px]">
                                <div className="flex items-center gap-2 mb-2 flex-wrap">
                                  <span className="px-2 py-0.5 rounded-full text-[10px] tracking-[0.25em] uppercase bg-white/10 text-white/80">{v.category}</span>
                                  {v.isShowcase && <span className="px-2 py-0.5 rounded-full text-[10px] tracking-[0.25em] uppercase gradient-crimson text-white inline-flex items-center gap-1"><Star className="w-3 h-3" /> Featured Live</span>}
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] tracking-[0.25em] uppercase ${v.status === 'approved' ? 'bg-green-500/20 text-green-300' : v.status === 'rejected' ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'}`}>{v.status || 'pending'}</span>
                                </div>
                                <h3 className="font-serif text-xl mb-1">{v.title}</h3>
                                {v.description && <p className="text-white/55 text-sm mb-2">{v.description}</p>}
                                <div className="text-xs text-white/40 flex flex-wrap gap-x-4 gap-y-1">
                                  <span>By {v.uploaderName} ({v.uploaderRole})</span>
                                  <span>{v.uploaderEmail}</span>
                                  <span>{(v.size / (1024*1024)).toFixed(1)} MB</span>
                                  <span>{new Date(v.createdAt).toLocaleString()}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button onClick={() => setPlayingId(playingId === v.id ? null : v.id)} className="px-3 py-1.5 rounded-full glass border border-white/10 hover:border-red-500/30 text-xs flex items-center gap-1.5">
                                  <Play className="w-3.5 h-3.5" /> {playingId === v.id ? 'Hide' : 'Play'}
                                </button>
                                {user.role === 'super_admin' && (
                                  <button onClick={() => toggleShowcase(v.id, !v.isShowcase)} className={`px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 transition ${v.isShowcase ? 'gradient-crimson text-white' : 'glass border border-white/10 hover:border-red-500/30 text-white/70'}`}>
                                    <Star className="w-3.5 h-3.5" /> {v.isShowcase ? 'Unfeature' : 'Feature Live'}
                                  </button>
                                )}
                                <button onClick={() => deleteVideoFn(v.id)} className="opacity-60 hover:opacity-100 hover:text-red-400 transition p-2 rounded-lg hover:bg-red-500/10">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {tab === 'submissions' && (
                <div className="space-y-3">
                  {submissions.length === 0 ? <Empty /> : submissions.map(s => (
                    <div key={s.id} className="glass p-6 rounded-2xl border border-white/5 group">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span className="px-3 py-1 rounded-full text-[10px] tracking-[0.2em] uppercase gradient-crimson text-white">{s.type}</span>
                          <span className="text-white/50 text-xs">{new Date(s.createdAt).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-white/40">{s.id.slice(0, 8)}</span>
                          <button onClick={() => deleteSubmission(s.id)} className="opacity-60 hover:opacity-100 hover:text-red-400 transition p-2 rounded-lg hover:bg-red-500/10" aria-label="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="grid md:grid-cols-2 gap-3">
                        {Object.entries(s.data || {}).map(([k, v]) => (
                          <div key={k}>
                            <div className="text-[10px] tracking-[0.2em] text-white/40 uppercase">{k}</div>
                            <div className="text-white/85 text-sm break-words">{String(v || '—')}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'users' && (
                <div className="glass rounded-2xl border border-white/5 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm min-w-[700px]">
                      <thead className="bg-white/5">
                        <tr className="text-left">
                          <th className="p-4 text-xs tracking-[0.2em] text-white/50 uppercase">User</th>
                          <th className="p-4 text-xs tracking-[0.2em] text-white/50 uppercase">Email</th>
                          <th className="p-4 text-xs tracking-[0.2em] text-white/50 uppercase">Role</th>
                          <th className="p-4 text-xs tracking-[0.2em] text-white/50 uppercase">Joined</th>
                          <th className="p-4 text-xs tracking-[0.2em] text-white/50 uppercase">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.length === 0 ? <tr><td colSpan="5" className="p-8"><Empty /></td></tr> : users.map(u => (
                          <tr key={u.id} className="border-t border-white/5">
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full gradient-crimson flex items-center justify-center text-xs font-bold">{u.name?.[0]?.toUpperCase()}</div>
                                {u.name}
                              </div>
                            </td>
                            <td className="p-4 text-white/70">{u.email}</td>
                            <td className="p-4"><RoleBadge role={u.role} /></td>
                            <td className="p-4 text-white/50 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value)} className="bg-black border border-white/10 rounded-lg px-2 py-1 text-xs">
                                  <option value="student">Student</option>
                                  <option value="teacher">Teacher</option>
                                  <option value="super_admin">Super Admin</option>
                                </select>
                                <button onClick={() => deleteUser(u.id, u.name)} disabled={u.id === user.id} className="opacity-60 hover:opacity-100 hover:text-red-400 disabled:opacity-20 disabled:cursor-not-allowed transition p-1.5 rounded-lg hover:bg-red-500/10" aria-label="Delete user">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'ai' && (
                <>
                  {convos.length > 0 && (
                    <div className="flex justify-end mb-4">
                      <button onClick={clearAllConvos} className="px-4 py-2 rounded-full glass border border-red-500/30 text-red-300 hover:bg-red-500/10 transition text-xs flex items-center gap-2">
                        <Trash2 className="w-3.5 h-3.5" /> Clear All
                      </button>
                    </div>
                  )}
                  <div className="space-y-3">
                    {convos.length === 0 ? <Empty /> : convos.map(c => (
                      <div key={c.id} className="glass p-6 rounded-2xl border border-white/5">
                        <div className="flex items-center justify-between mb-3">
                          <div className="text-white/40 text-xs">{new Date(c.createdAt).toLocaleString()}</div>
                          <button onClick={() => deleteConvo(c.id)} className="opacity-60 hover:opacity-100 hover:text-red-400 transition p-1.5 rounded-lg hover:bg-red-500/10" aria-label="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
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
                </>
              )}
            </>
          )}
        </div>
      </section>

      {/* Confirmation modal */}
      {confirm && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setConfirm(null)}>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-strong rounded-2xl border border-red-500/30 max-w-md w-full p-8"
          >
            <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mb-5">
              <AlertTriangle className="w-7 h-7 text-red-400" />
            </div>
            <h3 className="font-serif text-2xl mb-2">Delete {confirm.label}?</h3>
            <p className="text-white/60 text-sm mb-8">{confirm.detail} This action cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirm(null)} className="px-5 py-2.5 rounded-full glass border border-white/10 hover:border-white/30 text-sm transition">Cancel</button>
              <button onClick={() => { confirm.onConfirm(); setConfirm(null); }} className="px-5 py-2.5 rounded-full gradient-crimson glow-crimson-sm text-sm flex items-center gap-2">
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <Footer />
    </div>
  );
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="glass p-6 rounded-2xl border border-white/5 hover:border-red-500/30 transition">
      <div className="flex items-center justify-between mb-3"><Icon className="w-5 h-5 text-red-400" /></div>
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
