'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Users, FileText, Sparkles, Loader2, Shield, GraduationCap, User as UserIcon, MessageSquare, Trash2, AlertTriangle, Video, Play, Eye, Star, UserPlus, BookOpen, Save, Plus, X, Layers, FileEdit, Upload, Image as ImageIcon, Award, TrendingDown, Lock, Unlock, MessagesSquare, ShoppingBag } from 'lucide-react';
import ChatPanel from '@/components/ChatPanel';
import MarketplaceManager from '@/components/MarketplaceManager';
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
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [fsmeContent, setFsmeContent] = useState(null);
  const [savingCurriculum, setSavingCurriculum] = useState(false);
  const [groups, setGroups] = useState([]);
  const [evaluating, setEvaluating] = useState(null); // video being evaluated

  useEffect(() => {
    const t = localStorage.getItem('mome_token');
    const u = localStorage.getItem('mome_user');
    if (!t || !u) { router.push('/login'); return; }
    const parsed = JSON.parse(u);
    // Experts get their own dedicated dashboard
    if (parsed.role === 'expert') { router.replace('/expert'); return; }
    if (!['super_admin', 'admin'].includes(parsed.role)) { toast.error('Access denied. Staff only.'); router.push('/'); return; }
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${t}` } })
      .then((r) => {
        if (r.status === 401) {
          localStorage.removeItem('mome_token');
          localStorage.removeItem('mome_user');
          toast.error('Session expired. Please sign in again.');
          router.push('/login');
          return null;
        }
        return r.json();
      })
      .then((fresh) => {
        if (!fresh) return;
        const merged = { ...parsed, ...(fresh.user || {}) };
        if (merged.role === 'expert') { router.replace('/expert'); return; }
        setToken(t); setUser(merged);
        localStorage.setItem('mome_user', JSON.stringify(merged));
      })
      .catch(() => { setToken(t); setUser(parsed); });
  }, [router]);

  const headers = () => ({ Authorization: `Bearer ${token}` });

  const loadAll = async () => {
    if (!token) return;
    const [s, sub, us, c, v, g] = await Promise.all([
      fetch('/api/admin/stats', { headers: headers() }).then(r => r.json()).catch(() => ({})),
      fetch('/api/admin/submissions', { headers: headers() }).then(r => r.json()).catch(() => ({})),
      fetch('/api/admin/users', { headers: headers() }).then(r => r.json()).catch(() => ({})),
      fetch('/api/admin/conversations', { headers: headers() }).then(r => r.json()).catch(() => ({})),
      fetch('/api/admin/videos', { headers: headers() }).then(r => r.json()).catch(() => ({})),
      fetch('/api/admin/groups', { headers: headers() }).then(r => r.json()).catch(() => ({})),
    ]);
    setStats(s); setSubmissions(sub.items || []); setUsers(us.items || []); setConvos(c.items || []); setVideos(v.items || []); setGroups(g.items || []);
    setLoading(false);
  };

  useEffect(() => { if (token) loadAll(); }, [token]);

  useEffect(() => {
    if (!token) return;
    fetch('/api/site-content/fsme').then(r => r.json()).then(d => {
      setFsmeContent(d.content || defaultFsmeContent());
    }).catch(() => setFsmeContent(defaultFsmeContent()));
  }, [token]);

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

  const awardXp = async (video) => {
    // Replaced by EvaluateVideoModal. Kept as fallback for quick prompt.
    const amount = window.prompt(`Award XP to ${video.uploaderName}?`, '50');
    if (!amount) return;
    const amt = parseInt(amount, 10);
    if (isNaN(amt) || amt === 0) { toast.error('Invalid amount'); return; }
    const reason = window.prompt('Reason:', `For: ${video.title}`) || 'Video review';
    const res = await fetch('/api/admin/xp/award', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers() }, body: JSON.stringify({ videoId: video.id, amount: amt, reason }) });
    if (res.ok) toast.success(`${amt > 0 ? '+' : ''}${amt} XP applied`);
    else toast.error('Failed');
  };

  const createUser = async (data) => {
    const res = await fetch('/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers() }, body: JSON.stringify(data) });
    const json = await res.json();
    if (res.ok) { toast.success(`Account created. Welcome email sent to ${data.email}.`); setShowCreateUser(false); loadAll(); return true; }
    else { toast.error(json.error || 'Failed'); return false; }
  };

  const saveCurriculum = async () => {
    setSavingCurriculum(true);
    try {
      const res = await fetch('/api/admin/site-content/fsme', { method: 'PUT', headers: { 'Content-Type': 'application/json', ...headers() }, body: JSON.stringify({ content: fsmeContent }) });
      if (res.ok) toast.success('Curriculum saved. Live on the FSME page.');
      else toast.error('Failed to save');
    } catch { toast.error('Network error'); }
    finally { setSavingCurriculum(false); }
  };

  const updateModule = (i, field, val) => {
    const next = { ...fsmeContent };
    next.modules = [...(next.modules || [])];
    next.modules[i] = { ...next.modules[i], [field]: val };
    setFsmeContent(next);
  };
  const removeModule = (i) => {
    const next = { ...fsmeContent };
    next.modules = next.modules.filter((_, idx) => idx !== i);
    setFsmeContent(next);
  };
  const addModule = () => {
    const next = { ...fsmeContent };
    next.modules = [...(next.modules || []), { title: 'New Module', description: 'Describe this pillar.' }];
    setFsmeContent(next);
  };
  const updatePlan = (i, field, val) => {
    const next = { ...fsmeContent };
    next.plans = [...(next.plans || [])];
    next.plans[i] = { ...next.plans[i], [field]: val };
    setFsmeContent(next);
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
                  { id: 'groups', label: `Groups (${groups.length})`, icon: Layers },
                  { id: 'marketplace', label: 'Marketplace', icon: ShoppingBag },
                  { id: 'messages', label: 'My Messages', icon: MessagesSquare },
                  { id: 'chats-oversight', label: 'Chat Oversight', icon: MessageSquare, superOnly: true },
                  { id: 'staff', label: 'Staff Management', icon: Shield, superOnly: true },
                  { id: 'curriculum', label: 'FSME Curriculum', icon: BookOpen, superOnly: true },
                  { id: 'content', label: 'Page Content', icon: FileEdit, superOnly: true },
                  { id: 'founder', label: 'Founder Photo', icon: UserIcon, superOnly: true },
                  { id: 'ai', label: `AI Chats (${convos.length})`, icon: MessageSquare },
                ].filter(t => {
                  if (t.superOnly && user.role !== 'super_admin') return false;
                  return true;
                }).map(t => (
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
                                <button onClick={() => setEvaluating(v)} className="px-3 py-1.5 rounded-full glass border border-amber-500/30 text-amber-300 hover:bg-amber-500/10 text-xs flex items-center gap-1.5">
                                  <Award className="w-3.5 h-3.5" /> Evaluate
                                </button>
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
                                {user.role === 'super_admin' ? (
                                  <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value)} className="bg-black border border-white/10 rounded-lg px-2 py-1 text-xs">
                                    <option value="student">Student</option>
                                    <option value="teacher">Teacher</option>
                                    <option value="expert">Expert</option>
                                    <option value="admin">Admin</option>
                                    <option value="super_admin">Super Admin</option>
                                  </select>
                                ) : (
                                  <RoleBadge role={u.role} />
                                )}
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

              {tab === 'staff' && user.role === 'super_admin' && (
                <div>
                  <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
                    <div>
                      <h2 className="font-serif text-3xl gradient-text-metal">Staff Management</h2>
                      <p className="text-white/55 text-sm mt-1">Create and manage Super Admin, Admin, Expert, Teacher and Student accounts.</p>
                    </div>
                    <button onClick={() => setShowCreateUser(true)} className="px-5 py-2.5 rounded-full gradient-crimson glow-crimson-sm text-sm flex items-center gap-2">
                      <UserPlus className="w-4 h-4" /> Create Account
                    </button>
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {users.filter(u => ['super_admin', 'admin', 'expert', 'teacher'].includes(u.role)).map(u => (
                      <div key={u.id} className="glass p-5 rounded-2xl border border-white/5">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-full gradient-crimson flex items-center justify-center font-bold">{u.name?.[0]?.toUpperCase()}</div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">{u.name}</div>
                            <div className="text-xs text-white/50 truncate">{u.email}</div>
                          </div>
                        </div>
                        <RoleBadge role={u.role} />
                        <div className="mt-4 flex items-center gap-2">
                          <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value)} className="flex-1 bg-black border border-white/10 rounded-lg px-2 py-1.5 text-xs">
                            <option value="super_admin">Super Admin</option>
                            <option value="admin">Admin</option>
                            <option value="expert">Expert</option>
                            <option value="teacher">Teacher</option>
                            <option value="student">Student</option>
                          </select>
                          <button onClick={() => deleteUser(u.id, u.name)} disabled={u.id === user.id} className="p-1.5 rounded-lg hover:bg-red-500/10 hover:text-red-400 disabled:opacity-20 disabled:cursor-not-allowed">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {users.filter(u => ['super_admin', 'admin', 'expert', 'teacher'].includes(u.role)).length === 0 && (
                      <div className="md:col-span-3"><Empty /></div>
                    )}
                  </div>
                </div>
              )}

              {tab === 'curriculum' && user.role === 'super_admin' && fsmeContent && (
                <div>
                  <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
                    <div>
                      <h2 className="font-serif text-3xl gradient-text-metal">FSME Curriculum Manager</h2>
                      <p className="text-white/55 text-sm mt-1">Edit the pillars and pricing shown on the public FSME page.</p>
                    </div>
                    <button onClick={saveCurriculum} disabled={savingCurriculum} className="px-5 py-2.5 rounded-full gradient-crimson glow-crimson-sm text-sm flex items-center gap-2 disabled:opacity-50">
                      {savingCurriculum ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save and Publish
                    </button>
                  </div>

                  <div className="glass p-6 rounded-2xl border border-white/5 mb-6">
                    <div className="text-xs tracking-[0.25em] text-red-400 uppercase mb-3">Hero</div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <FieldInput label="Headline" value={fsmeContent.headline || ''} onChange={(v) => setFsmeContent({...fsmeContent, headline: v})} />
                      <FieldInput label="Subheadline" value={fsmeContent.subheadline || ''} onChange={(v) => setFsmeContent({...fsmeContent, subheadline: v})} />
                    </div>
                  </div>

                  <div className="glass p-6 rounded-2xl border border-white/5 mb-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-xs tracking-[0.25em] text-red-400 uppercase">Pillars ({fsmeContent.modules?.length || 0})</div>
                      <button onClick={addModule} className="px-3 py-1.5 rounded-full glass border border-white/10 hover:border-red-500/30 text-xs flex items-center gap-1.5"><Plus className="w-3 h-3" /> Add Pillar</button>
                    </div>
                    <div className="space-y-3">
                      {(fsmeContent.modules || []).map((m, i) => (
                        <div key={i} className="bg-black/40 rounded-xl p-4 border border-white/5">
                          <div className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-full gradient-crimson flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</div>
                            <div className="flex-1 grid md:grid-cols-3 gap-3">
                              <FieldInput label="Title" value={m.title || ''} onChange={(v) => updateModule(i, 'title', v)} />
                              <div className="md:col-span-2">
                                <FieldInput label="Description" value={m.description || ''} onChange={(v) => updateModule(i, 'description', v)} />
                              </div>
                            </div>
                            <button onClick={() => removeModule(i)} className="p-2 rounded-lg hover:bg-red-500/10 hover:text-red-400 shrink-0 mt-5"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="glass p-6 rounded-2xl border border-white/5">
                    <div className="text-xs tracking-[0.25em] text-red-400 uppercase mb-4">Pricing Plans</div>
                    <div className="grid md:grid-cols-3 gap-4">
                      {(fsmeContent.plans || []).map((p, i) => (
                        <div key={i} className="bg-black/40 rounded-xl p-4 border border-white/5 space-y-2">
                          <FieldInput label="Plan Name" value={p.name || ''} onChange={(v) => updatePlan(i, 'name', v)} />
                          <FieldInput label="Price" value={p.price || ''} onChange={(v) => updatePlan(i, 'price', v)} />
                          <FieldInput label="Tag" value={p.tag || ''} onChange={(v) => updatePlan(i, 'tag', v)} />
                          <FieldInput label="Features (comma separated)" value={(p.features || []).join(', ')} onChange={(v) => updatePlan(i, 'features', v.split(',').map(s => s.trim()).filter(Boolean))} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}


              {tab === 'groups' && (
                <GroupsManager token={token} groups={groups} users={users} reload={loadAll} />
              )}

              {tab === 'messages' && (
                <ChatPanel token={token} currentUser={user} />
              )}

              {tab === 'marketplace' && (
                <MarketplaceManager token={token} />
              )}

              {tab === 'chats-oversight' && user.role === 'super_admin' && (
                <ChatsOversight token={token} />
              )}

              {tab === 'content' && user.role === 'super_admin' && (
                <ContentManager token={token} />
              )}

              {tab === 'founder' && user.role === 'super_admin' && (
                <FounderPhotoEditor token={token} />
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

      {showCreateUser && <CreateUserModal onClose={() => setShowCreateUser(false)} onCreate={createUser} />}

      {evaluating && <EvaluateVideoModal video={evaluating} token={token} onClose={() => { setEvaluating(null); loadAll(); }} />}

      <Footer />
    </div>
  );
}

// =============== EVALUATE VIDEO MODAL ===============
function EvaluateVideoModal({ video, token, onClose }) {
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
      // 1. Update status
      if (status !== video.status) {
        await fetch(`/api/admin/videos/${video.id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ status }),
        });
      }
      // 2. Award/reduce XP
      const amt = parseInt(amount, 10);
      if (amt && amt !== 0) {
        const res = await fetch('/api/admin/xp/award', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ videoId: video.id, amount: amt, reason }),
        });
        if (!res.ok) {
          const j = await res.json();
          toast.error(j.error || 'Failed to award XP');
          setSubmitting(false);
          return;
        }
      }
      toast.success(`Evaluation saved. ${amt > 0 ? `+${amt}` : amt} XP to ${video.uploaderName}.`);
      onClose();
    } catch { toast.error('Network error'); }
    finally { setSubmitting(false); }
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
              {['pending', 'approved', 'rejected'].map(s => (
                <button key={s} onClick={() => setStatus(s)} className={`px-4 py-2 rounded-full text-xs uppercase tracking-[0.2em] transition ${status === s ? 'gradient-crimson text-white' : 'glass border border-white/10 text-white/60 hover:border-red-500/30'}`}>{s}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs tracking-[0.25em] text-white/50 uppercase mb-3 block">Quick XP Presets</label>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
              {presets.map(p => (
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
              <p className="text-[10px] text-white/40 mt-1">Positive to award, negative to reduce. -10000 to 10000.</p>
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

// =============== FOUNDER PHOTO EDITOR ===============
function FounderPhotoEditor({ token }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(`/api/founder-photo?t=${Date.now()}`);
  const [uploading, setUploading] = useState(false);

  const onPick = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) { toast.error('Max 10MB'); return; }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const upload = async () => {
    if (!file) { toast.error('Choose an image'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/founder-photo', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
      const data = await res.json();
      if (res.ok) {
        toast.success('Founder photo updated. Live on the Founder page.');
        setPreview(`/api/founder-photo?t=${Date.now()}`);
        setFile(null);
      } else toast.error(data.error || 'Upload failed');
    } catch { toast.error('Network error'); }
    finally { setUploading(false); }
  };

  return (
    <div>
      <h2 className="font-serif text-3xl gradient-text-metal mb-2">Founder Photo</h2>
      <p className="text-white/55 text-sm mb-6">Upload a portrait of Pavitra Sharma. Shown on the public Founder page. PNG, JPG or WEBP up to 10MB.</p>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="glass-strong rounded-2xl p-6 border border-red-500/20">
          <div className="aspect-[4/5] rounded-xl overflow-hidden border border-white/10 bg-black/30 relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Founder preview" className="w-full h-full object-cover" />
          </div>
        </div>
        <div className="glass-strong rounded-2xl p-6 border border-white/10 space-y-4">
          <label className="block">
            <span className="text-xs tracking-[0.25em] text-white/50 uppercase">Select new photo</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onPick} className="mt-2 w-full text-sm text-white/70 file:mr-4 file:py-2.5 file:px-5 file:rounded-full file:border-0 file:gradient-crimson file:text-white file:cursor-pointer" />
          </label>
          {file && (
            <div className="text-xs text-white/55">
              {file.name} · {(file.size / (1024*1024)).toFixed(2)} MB
            </div>
          )}
          <button onClick={upload} disabled={uploading || !file} className="w-full px-5 py-3 rounded-full gradient-crimson glow-crimson-sm text-sm flex items-center justify-center gap-2 disabled:opacity-50">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Upload className="w-4 h-4" /> Publish Photo</>}
          </button>
          <p className="text-[10px] text-white/40">The image is stored on the server and served via /api/founder-photo for production reliability.</p>
        </div>
      </div>
    </div>
  );
}

// =============== GROUPS MANAGER ===============
function GroupsManager({ token, groups, users, reload }) {
  const [pickingForGroup, setPickingForGroup] = useState(null);

  const removeMember = async (groupId, userId, userName) => {
    if (!window.confirm(`Remove ${userName} from this group?`)) return;
    const res = await fetch(`/api/admin/groups/${groupId}/members/${userId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) { toast.success('Member removed'); reload(); }
    else toast.error('Failed');
  };

  const addMember = async (groupId, userId) => {
    const res = await fetch(`/api/admin/groups/${groupId}/members`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId }),
    });
    const data = await res.json();
    if (res.ok) { toast.success('Member added'); setPickingForGroup(null); reload(); }
    else toast.error(data.error || 'Failed');
  };

  const toggleLock = async (group) => {
    const next = !group.adminUnlocked;
    const res = await fetch(`/api/admin/groups/${group.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ adminUnlocked: next }),
    });
    if (res.ok) { toast.success(next ? 'Group unlocked. Members can now leave.' : 'Group locked.'); reload(); }
    else toast.error('Failed');
  };

  const renameGroup = async (group) => {
    const name = window.prompt('New group name:', group.name);
    if (!name || name === group.name) return;
    const res = await fetch(`/api/admin/groups/${group.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name }),
    });
    if (res.ok) { toast.success('Renamed'); reload(); }
    else toast.error('Failed');
  };

  const dissolveGroup = async (group) => {
    if (!window.confirm(`Dissolve "${group.name}" and free all ${group.members?.length || 0} members?`)) return;
    const res = await fetch(`/api/admin/groups/${group.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) { toast.success('Group dissolved'); reload(); }
    else toast.error('Failed');
  };

  const awardGroupXp = async (group) => {
    const amt = window.prompt(`Award/penalize XP to ALL ${group.members?.length || 0} members of "${group.name}".\nEnter amount (negative for penalty):`, '50');
    if (!amt) return;
    const amount = parseInt(amt, 10);
    if (isNaN(amount) || amount === 0) { toast.error('Invalid amount'); return; }
    const reason = window.prompt('Reason:', amount > 0 ? 'Outstanding team work' : 'No submission this week') || (amount > 0 ? 'Group bonus' : 'Group penalty');
    const res = await fetch('/api/admin/xp/award', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ groupId: group.id, amount, reason }),
    });
    if (res.ok) { toast.success(`${amount > 0 ? '+' : ''}${amount} XP to ${group.members?.length || 0} members.`); reload(); }
    else toast.error('Failed');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="font-serif text-3xl gradient-text-metal">Groups Manager</h2>
          <p className="text-white/55 text-sm mt-1">Teams of up to 5. Once 2+ members join, a group is locked. Only staff can add or remove members from locked groups.</p>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="text-center py-16 text-white/40">No groups yet. Students can form their own from their dashboard.</div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {groups.map(g => {
            const locked = (g.members?.length || 0) >= 2 && !g.adminUnlocked;
            return (
              <div key={g.id} className="glass-strong rounded-2xl p-6 border border-white/10">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-serif text-2xl">{g.name}</h3>
                      {locked ? <Lock className="w-4 h-4 text-red-400" /> : <Unlock className="w-4 h-4 text-emerald-400" />}
                    </div>
                    <div className="text-xs text-white/50">Code: <code className="text-red-300">{g.code}</code> · {(g.members?.length || 0)}/5 members · {(g.totalXp || 0).toLocaleString()} XP total</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => renameGroup(g)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/60 hover:text-white" title="Rename"><FileEdit className="w-4 h-4" /></button>
                    <button onClick={() => toggleLock(g)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/60 hover:text-white" title={locked ? 'Unlock (allow leave)' : 'Lock'}>{locked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}</button>
                    <button onClick={() => dissolveGroup(g)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-white/60 hover:text-red-400" title="Dissolve"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  {(g.members || []).map(m => (
                    <div key={m.id} className="flex items-center justify-between bg-black/30 rounded-lg px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-full gradient-crimson flex items-center justify-center text-[10px] font-bold shrink-0">{m.name?.[0]?.toUpperCase()}</div>
                        <div className="min-w-0">
                          <div className="text-sm truncate">{m.name}</div>
                          <div className="text-[10px] text-white/40 truncate">{m.email}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-red-300">{(m.xp || 0).toLocaleString()}</span>
                        <button onClick={() => removeMember(g.id, m.id, m.name)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-white/40 hover:text-red-400"><X className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-3 border-t border-white/5">
                  {(g.members?.length || 0) < 5 && (
                    <button onClick={() => setPickingForGroup(pickingForGroup === g.id ? null : g.id)} className="px-3 py-2 rounded-full glass border border-white/10 hover:border-red-500/30 text-xs flex items-center gap-1.5">
                      <UserPlus className="w-3.5 h-3.5" /> Add Member
                    </button>
                  )}
                  <button onClick={() => awardGroupXp(g)} className="px-3 py-2 rounded-full glass border border-amber-500/30 text-amber-300 hover:bg-amber-500/10 text-xs flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" /> Group XP
                  </button>
                </div>

                {pickingForGroup === g.id && (
                  <div className="mt-3 bg-black/40 rounded-lg p-3 border border-white/10 max-h-56 overflow-y-auto">
                    <div className="text-[10px] tracking-[0.25em] text-white/50 uppercase mb-2">Select a student or teacher</div>
                    {users.filter(u => ['student', 'teacher'].includes(u.role) && !g.members.find(m => m.id === u.id)).slice(0, 30).map(u => (
                      <button key={u.id} onClick={() => addMember(g.id, u.id)} className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 flex items-center justify-between">
                        <span className="text-sm">{u.name}</span>
                        <span className="text-[10px] text-white/40">{u.email}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// =============== GLOBAL CONTENT MANAGER ===============
const CONTENT_TEMPLATES = {
  home: {
    label: 'Home Page',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow Tag', default: '— THE FUTURE OF EDUCATION' },
      { key: 'headline', label: 'Headline', default: 'MØMÉ', textarea: false },
      { key: 'subheadline', label: 'Subheadline', default: 'Mother Of Modern Education', textarea: false },
      { key: 'intro', label: 'Intro Paragraph', default: 'A futuristic educational ecosystem reshaping how generations learn, think and lead.', textarea: true },
      { key: 'ctaPrimary', label: 'Primary CTA Text', default: 'Explore FSME' },
      { key: 'ctaSecondary', label: 'Secondary CTA Text', default: 'Become a Partner' },
    ],
  },
  about: {
    label: 'About Page',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow Tag', default: '— OUR PHILOSOPHY' },
      { key: 'headline', label: 'Headline', default: 'A school is not a building.' },
      { key: 'subheadline', label: 'Subheadline', default: 'It is a stance on what humanity should become.' },
      { key: 'body1', label: 'Body Paragraph 1', default: 'MØMÉ is a movement to reimagine the institutional standard of education.', textarea: true },
      { key: 'body2', label: 'Body Paragraph 2', default: 'We engineer curriculum, character and confidence as one continuous discipline.', textarea: true },
    ],
  },
  careers: {
    label: 'Careers Page',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow Tag', default: '— JOIN THE MOVEMENT' },
      { key: 'headline', label: 'Headline', default: 'Build the future of education.' },
      { key: 'subheadline', label: 'Subheadline', default: 'We hire visionaries, builders and educators.', textarea: true },
    ],
  },
  partnership: {
    label: 'School Partnership Page',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow Tag', default: '— FOR SCHOOLS' },
      { key: 'headline', label: 'Headline', default: 'Partner with MØMÉ.' },
      { key: 'subheadline', label: 'Subheadline', default: 'Deploy FSME across your campus.', textarea: true },
    ],
  },
  contact: {
    label: 'Contact Page',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow Tag', default: '— GET IN TOUCH' },
      { key: 'headline', label: 'Headline', default: 'Speak with MØMÉ.' },
      { key: 'subheadline', label: 'Subheadline', default: 'Real humans. Refined answers.', textarea: true },
      { key: 'email', label: 'Contact Email', default: 'themomentis.mome@gmail.com' },
      { key: 'phone', label: 'Contact Phone', default: '+91 9817034041' },
    ],
  },
  founder: {
    label: 'Founder Page',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow Tag', default: '— THE FOUNDER' },
      { key: 'name', label: 'Founder Name', default: 'Pavitra Sharma' },
      { key: 'tagline', label: 'Tagline', default: 'Actor. Author. Entrepreneur. Visionary.' },
      { key: 'bio1', label: 'Bio Paragraph 1', default: 'Pavitra Sharma is the architect of MØMÉ and its flagship FSME program.', textarea: true },
      { key: 'bio2', label: 'Bio Paragraph 2', default: 'His vision did not begin with a curriculum. It began with a question.', textarea: true },
      { key: 'quote', label: 'Pull Quote', default: 'We owe the next generation more than information. We owe them imagination, identity and the institutional courage to use both.', textarea: true },
    ],
  },
};

function ContentManager({ token }) {  const [page, setPage] = useState('home');
  const [content, setContent] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadPage = async (key) => {
    setLoading(true);
    try {
      const r = await fetch(`/api/site-content/page_${key}`);
      const d = await r.json();
      const tpl = CONTENT_TEMPLATES[key];
      const next = {};
      tpl.fields.forEach(f => { next[f.key] = d.content?.[f.key] ?? f.default; });
      setContent(next);
    } catch {
      const tpl = CONTENT_TEMPLATES[key];
      const next = {};
      tpl.fields.forEach(f => { next[f.key] = f.default; });
      setContent(next);
    } finally { setLoading(false); }
  };

  useEffect(() => { loadPage(page); }, [page]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/site-content/page_${page}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content }),
      });
      if (res.ok) toast.success(`${CONTENT_TEMPLATES[page].label} published.`);
      else toast.error('Failed to save');
    } catch { toast.error('Network error'); }
    finally { setSaving(false); }
  };

  const resetToDefault = () => {
    if (!window.confirm('Reset all fields on this page to their original defaults?')) return;
    const tpl = CONTENT_TEMPLATES[page];
    const next = {};
    tpl.fields.forEach(f => { next[f.key] = f.default; });
    setContent(next);
    toast.info('Defaults loaded. Click Publish to save.');
  };

  const tpl = CONTENT_TEMPLATES[page];

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="font-serif text-3xl gradient-text-metal">Page Content Manager</h2>
          <p className="text-white/55 text-sm mt-1">Edit the headline, copy and CTAs of any public page. Changes go live instantly.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={resetToDefault} className="px-4 py-2.5 rounded-full glass border border-white/10 hover:border-red-500/30 text-sm">Reset to Defaults</button>
          <button onClick={save} disabled={saving} className="px-5 py-2.5 rounded-full gradient-crimson glow-crimson-sm text-sm flex items-center gap-2 disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> Publish</>}
          </button>
        </div>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        {Object.entries(CONTENT_TEMPLATES).map(([k, v]) => (
          <button key={k} onClick={() => setPage(k)} className={`px-4 py-2 rounded-full text-xs uppercase tracking-[0.2em] transition ${page === k ? 'gradient-crimson text-white' : 'glass border border-white/10 text-white/60 hover:border-red-500/30'}`}>
            {v.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-red-400" /></div>
      ) : (
        <div className="glass-strong rounded-2xl p-6 border border-white/10 space-y-4">
          <div className="text-xs tracking-[0.25em] text-red-400 uppercase mb-2">{tpl.label}</div>
          {tpl.fields.map(f => (
            <label key={f.key} className="block">
              <span className="text-[10px] tracking-[0.25em] text-white/50 uppercase">{f.label}</span>
              {f.textarea ? (
                <textarea rows={3} value={content[f.key] || ''} onChange={(e) => setContent({...content, [f.key]: e.target.value})} className="mt-1.5 w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500/50" />
              ) : (
                <input type="text" value={content[f.key] || ''} onChange={(e) => setContent({...content, [f.key]: e.target.value})} className="mt-1.5 w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500/50" />
              )}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}


function CreateUserModal({ onClose, onCreate }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'admin' });
  const [loading, setLoading] = useState(false);
  const genPassword = () => {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let p = '';
    for (let i = 0; i < 12; i++) p += chars[Math.floor(Math.random() * chars.length)];
    setForm({ ...form, password: p });
  };
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const ok = await onCreate(form);
    setLoading(false);
    if (ok) setForm({ name: '', email: '', password: '', role: 'admin' });
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} onClick={(e) => e.stopPropagation()} className="glass-strong rounded-3xl border border-red-500/30 max-w-lg w-full p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-2">— NEW ACCOUNT</div>
            <h3 className="font-serif text-3xl gradient-text-metal">Create Staff or User</h3>
          </div>
          <button onClick={onClose} className="p-2 text-white/60 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <FieldInput label="Full Name" value={form.name} onChange={(v) => setForm({...form, name: v})} required />
          <FieldInput label="Email" type="email" value={form.email} onChange={(v) => setForm({...form, email: v})} required />
          <label className="block">
            <span className="text-xs tracking-[0.25em] text-white/50 uppercase">Role</span>
            <select value={form.role} onChange={(e) => setForm({...form, role: e.target.value})} className="mt-2 w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50">
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
              <option value="expert">MØMÉ Expert</option>
              <option value="teacher">Teacher</option>
              <option value="student">Student</option>
            </select>
          </label>
          <div>
            <label className="block">
              <span className="text-xs tracking-[0.25em] text-white/50 uppercase">Password (min 6)</span>
              <div className="flex gap-2 mt-2">
                <input required type="text" value={form.password} onChange={(e) => setForm({...form, password: e.target.value})} className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50" />
                <button type="button" onClick={genPassword} className="px-3 rounded-xl glass border border-white/10 hover:border-red-500/30 text-xs">Generate</button>
              </div>
            </label>
            <p className="text-[10px] text-white/40 mt-1">A welcome email with these credentials will be sent automatically.</p>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-full glass border border-white/10 text-sm">Cancel</button>
            <button type="submit" disabled={loading} className="px-6 py-2.5 rounded-full gradient-crimson glow-crimson-sm text-sm flex items-center gap-2 disabled:opacity-50">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><UserPlus className="w-4 h-4" /> Create Account</>}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function FieldInput({ label, value, onChange, type = 'text', required }) {
  return (
    <label className="block">
      <span className="text-[10px] tracking-[0.25em] text-white/50 uppercase">{label}</span>
      <input required={required} type={type} value={value} onChange={(e) => onChange(e.target.value)} className="mt-1.5 w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500/50" />
    </label>
  );
}

function defaultFsmeContent() {
  return {
    headline: 'FSME',
    subheadline: 'Future Skills and Modern Education',
    modules: [
      { title: 'Public Speaking', description: 'Command stages, rooms and screens with poise and persuasion.' },
      { title: 'Entrepreneurship', description: 'From ideation to execution. Build ventures, not resumes.' },
      { title: 'Leadership', description: 'Lead with vision, listen with depth, decide with clarity.' },
      { title: 'AI and Technology Awareness', description: 'Understand, harness and ethically shape intelligent systems.' },
      { title: 'Personality Development', description: 'A signature presence, confident, refined, magnetic.' },
      { title: 'Creative Intelligence', description: 'See what others miss. Build what others cannot imagine.' },
      { title: 'Innovation Mindset', description: 'A disciplined obsession with making things better.' },
      { title: 'Confidence Building', description: 'Stillness, certainty and self-belief by design.' },
      { title: 'Real-World Learning', description: 'Live projects. Real impact. Tangible outcomes.' },
      { title: 'Communication Mastery', description: 'Listening, writing, speaking, the trinity of influence.' },
    ],
    plans: [
      { name: 'Foundation', price: '1,000', tag: 'Per student / month', features: ['Core FSME curriculum', 'Weekly live workshops', 'Learning resources', 'Community access'] },
      { name: 'Accelerator', price: '2,500', tag: 'Per student / month', features: ['Everything in Foundation', '1:1 mentor sessions', 'Real-world projects', 'Certifications', 'Priority support'] },
      { name: 'Institutional', price: 'Custom', tag: 'Per school / annually', features: ['Whole-school deployment', 'Dedicated mentors', 'Teacher training', 'Custom curriculum', 'Branded portal'] },
    ],
  };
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

// =============== CHATS OVERSIGHT (Super Admin) ===============
function ChatsOversight({ token }) {
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeThread, setActiveThread] = useState(null);
  const [threadMessages, setThreadMessages] = useState([]);
  const [search, setSearch] = useState('');

  const load = async () => {
    try {
      const r = await fetch('/api/admin/chats', { headers: { Authorization: `Bearer ${token}` } });
      const d = await r.json();
      setThreads(d.items || []);
    } catch { /* noop */ }
    finally { setLoading(false); }
  };

  const openThread = async (t) => {
    setActiveThread(t);
    setThreadMessages([]);
    try {
      const r = await fetch(`/api/admin/chats/${encodeURIComponent(t.threadId)}`, { headers: { Authorization: `Bearer ${token}` } });
      const d = await r.json();
      setThreadMessages(d.messages || []);
    } catch { /* noop */ }
  };

  const deleteThread = async (t) => {
    if (!window.confirm(`Delete this entire conversation (${t.messageCount} messages)?`)) return;
    const r = await fetch(`/api/admin/chats/${encodeURIComponent(t.threadId)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (r.ok) { toast.success('Thread deleted'); setActiveThread(null); load(); }
    else toast.error('Failed');
  };

  useEffect(() => { if (token) load(); /* eslint-disable-next-line */ }, [token]);

  const filtered = threads.filter((t) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return t.participants?.some((p) => p.name?.toLowerCase().includes(s)) || t.lastMessage?.text?.toLowerCase().includes(s);
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="font-serif text-3xl gradient-text-metal">Chat Oversight</h2>
          <p className="text-white/55 text-sm mt-1">Every private conversation between staff, teachers and students. Confidential audit log for safety and compliance.</p>
        </div>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or message..." className="bg-white/5 border border-white/10 rounded-full px-4 py-2 text-sm text-white focus:outline-none focus:border-red-500/40" />
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-red-400" /></div>
      ) : threads.length === 0 ? (
        <div className="text-center py-16 text-white/40">No conversations yet.</div>
      ) : (
        <div className="grid md:grid-cols-[360px_1fr] gap-4">
          <div className="glass-strong rounded-2xl border border-white/10 max-h-[640px] overflow-y-auto">
            {filtered.map((t) => (
              <button key={t.threadId} onClick={() => openThread(t)} className={`w-full text-left px-4 py-3 border-b border-white/5 hover:bg-red-500/5 ${activeThread?.threadId === t.threadId ? 'bg-red-500/10' : ''}`}>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {(t.participants || []).slice(0, 2).map((p, i) => (
                      <span key={i} className="text-xs text-white truncate">{p.name}{i === 0 ? ' ↔' : ''}</span>
                    ))}
                  </div>
                  <span className="text-[10px] text-white/40 shrink-0">{t.messageCount}</span>
                </div>
                <div className="text-[10px] text-white/40 truncate">{t.lastMessage?.text}</div>
                <div className="text-[9px] text-white/30 mt-1">{t.lastMessage?.createdAt && new Date(t.lastMessage.createdAt).toLocaleString()}</div>
              </button>
            ))}
          </div>

          <div className="glass-strong rounded-2xl border border-white/10 p-5 min-h-[400px]">
            {!activeThread ? (
              <div className="h-full flex items-center justify-center text-white/40 text-sm">Select a thread to view full conversation.</div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/5 gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {(activeThread.participants || []).map((p, i) => (
                      <span key={i} className="text-xs glass border border-white/10 px-2 py-1 rounded-full">{p.name} · <span className="text-white/40 capitalize">{p.role?.replace('_', ' ')}</span></span>
                    ))}
                  </div>
                  <button onClick={() => deleteThread(activeThread)} className="px-3 py-1.5 rounded-full glass border border-red-500/30 text-red-300 hover:bg-red-500/10 text-xs flex items-center gap-1.5">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
                <div className="space-y-2 max-h-[520px] overflow-y-auto pr-2">
                  {threadMessages.map((m) => (
                    <div key={m.id} className="bg-black/20 rounded-xl p-3 border border-white/5">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-white/80">{m.senderName} <span className="text-white/40 text-[10px] capitalize">({m.senderRole?.replace('_', ' ')})</span></span>
                        <span className="text-[10px] text-white/40">{new Date(m.createdAt).toLocaleString()}</span>
                      </div>
                      <div className="text-sm text-white/85 whitespace-pre-wrap break-words">{m.text}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

