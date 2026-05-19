'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Upload, Video, Loader2, Trash2, Play, Sparkles, Clock, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function Dashboard() {
  const router = useRouter();
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [form, setForm] = useState({ title: '', description: '', category: 'workshop' });
  const [file, setFile] = useState(null);
  const [playingId, setPlayingId] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    const t = localStorage.getItem('mome_token');
    const u = localStorage.getItem('mome_user');
    if (!t || !u) { router.push('/login'); return; }
    setToken(t); setUser(JSON.parse(u));
  }, [router]);

  const load = async () => {
    if (!token) return;
    const res = await fetch('/api/videos', { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setVideos(data.items || []);
    setLoading(false);
  };
  useEffect(() => { if (token) load(); }, [token]);

  const upload = async (e) => {
    e.preventDefault();
    if (!file) { toast.error('Choose a video file'); return; }
    if (!form.title.trim()) { toast.error('Enter a title'); return; }
    if (file.size > 200 * 1024 * 1024) { toast.error('File exceeds 200MB'); return; }
    setUploading(true); setProgress(0);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('category', form.category);

      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/videos/upload');
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100)); };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve(JSON.parse(xhr.responseText));
          else { try { reject(JSON.parse(xhr.responseText).error); } catch { reject('Upload failed'); } }
        };
        xhr.onerror = () => reject('Network error');
        xhr.send(fd);
      });
      toast.success('Video submitted! The MØMÉ team has been notified.');
      setForm({ title: '', description: '', category: 'workshop' });
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      load();
    } catch (e) { toast.error(String(e) || 'Upload failed'); }
    finally { setUploading(false); setProgress(0); }
  };

  const deleteVideo = (id) => setConfirm({
    label: 'this video',
    detail: 'The video file and its metadata will be permanently removed.',
    onConfirm: async () => {
      const res = await fetch(`/api/videos/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) { toast.success('Video removed'); setVideos(videos.filter(v => v.id !== id)); }
      else toast.error('Failed to delete');
    },
  });

  if (!user) return null;
  const canUpload = user.role === 'teacher' || user.role === 'student';

  return (
    <div className="bg-black text-white min-h-screen">
      <Navbar />
      <section className="relative pt-32 pb-12 px-6 bg-cinematic noise">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="px-3 py-1 rounded-full glass border border-red-500/30 inline-flex items-center gap-2 mb-4">
              <Sparkles className="w-3 h-3 text-red-400" />
              <span className="text-[10px] tracking-[0.3em] text-red-300 uppercase">{user.role}</span>
            </div>
            <h1 className="font-serif text-5xl md:text-6xl gradient-text-crimson text-glow">Your Studio</h1>
            <p className="text-white/55 mt-2">Welcome, {user.name}. Submit your work for review and the chance to be featured.</p>
          </motion.div>
        </div>
      </section>

      <section className="px-6 pb-20">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-5 gap-8">
          {canUpload && (
            <div className="lg:col-span-2">
              <div className="glass-strong rounded-2xl p-8 border border-red-500/20 gradient-border">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl gradient-crimson flex items-center justify-center"><Upload className="w-5 h-5 text-white" /></div>
                  <div>
                    <h2 className="font-serif text-2xl">Submit a Video</h2>
                    <p className="text-xs text-white/50">MP4, WebM, MOV · up to 200MB</p>
                  </div>
                </div>
                <form onSubmit={upload} className="space-y-4">
                  <Field label="Title" value={form.title} onChange={(v) => setForm({...form, title: v})} required />
                  <label className="block">
                    <span className="text-xs tracking-[0.25em] text-white/50 uppercase">Category</span>
                    <select value={form.category} onChange={(e) => setForm({...form, category: e.target.value})} className="mt-2 w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50">
                      <option value="workshop">Workshop</option>
                      <option value="competition">Competition</option>
                      <option value="achievement">Achievement</option>
                      <option value="presentation">Presentation</option>
                      <option value="event">Event Recording</option>
                      <option value="scholarship">Scholarship Entry</option>
                    </select>
                  </label>
                  <Field label="Description" textarea value={form.description} onChange={(v) => setForm({...form, description: v})} />
                  <label className="block">
                    <span className="text-xs tracking-[0.25em] text-white/50 uppercase">Video File</span>
                    <input ref={fileRef} type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(e) => setFile(e.target.files?.[0])} className="mt-2 w-full text-sm text-white/70 file:mr-4 file:py-2.5 file:px-5 file:rounded-full file:border-0 file:gradient-crimson file:text-white file:cursor-pointer" />
                    {file && <div className="mt-2 text-xs text-white/50">{file.name} · {(file.size / (1024*1024)).toFixed(2)} MB</div>}
                  </label>
                  {uploading && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs text-white/60"><span>Uploading...</span><span>{progress}%</span></div>
                      <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full gradient-crimson transition-all" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  )}
                  <button type="submit" disabled={uploading} className="w-full btn-premium px-6 py-3.5 rounded-full gradient-crimson glow-crimson-sm flex items-center justify-center gap-2 disabled:opacity-50">
                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Submit Video <Upload className="w-4 h-4" /></>}
                  </button>
                </form>
              </div>
            </div>
          )}

          <div className={canUpload ? 'lg:col-span-3' : 'lg:col-span-5'}>
            <div className="flex items-center gap-3 mb-6">
              <Video className="w-5 h-5 text-red-400" />
              <h2 className="font-serif text-2xl">Your Submissions ({videos.length})</h2>
            </div>
            {loading ? (
              <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-red-400" /></div>
            ) : videos.length === 0 ? (
              <div className="glass rounded-2xl border border-white/5 p-12 text-center text-white/40">No videos submitted yet.</div>
            ) : (
              <div className="space-y-4">
                {videos.map(v => (
                  <div key={v.id} className="glass rounded-2xl border border-white/5 overflow-hidden hover:border-red-500/30 transition">
                    {playingId === v.id ? (
                      <video controls autoPlay className="w-full max-h-[400px] bg-black" src={`/api/videos/${v.id}/stream?token=${token}`}>
                        Your browser does not support video playback.
                      </video>
                    ) : null}
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] tracking-[0.25em] uppercase text-red-400">{v.category}</span>
                            <StatusBadge status={v.status} showcase={v.isShowcase} />
                          </div>
                          <h3 className="font-serif text-xl">{v.title}</h3>
                          {v.description && <p className="text-white/55 text-sm mt-1">{v.description}</p>}
                          <div className="text-xs text-white/40 mt-2">{(v.size / (1024*1024)).toFixed(1)} MB · {new Date(v.createdAt).toLocaleString()}</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button onClick={() => setPlayingId(playingId === v.id ? null : v.id)} className="px-3 py-1.5 rounded-full glass border border-white/10 hover:border-red-500/30 text-xs flex items-center gap-1.5">
                            <Play className="w-3.5 h-3.5" /> {playingId === v.id ? 'Hide' : 'Play'}
                          </button>
                          <button onClick={() => deleteVideo(v.id)} className="opacity-60 hover:opacity-100 hover:text-red-400 transition p-2 rounded-lg hover:bg-red-500/10">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {confirm && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setConfirm(null)}>
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} onClick={(e) => e.stopPropagation()} className="glass-strong rounded-2xl border border-red-500/30 max-w-md w-full p-8">
            <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mb-5"><AlertTriangle className="w-7 h-7 text-red-400" /></div>
            <h3 className="font-serif text-2xl mb-2">Delete {confirm.label}?</h3>
            <p className="text-white/60 text-sm mb-8">{confirm.detail}</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirm(null)} className="px-5 py-2.5 rounded-full glass border border-white/10 text-sm">Cancel</button>
              <button onClick={() => { confirm.onConfirm(); setConfirm(null); }} className="px-5 py-2.5 rounded-full gradient-crimson text-sm flex items-center gap-2"><Trash2 className="w-4 h-4" /> Delete</button>
            </div>
          </motion.div>
        </div>
      )}
      <Footer />
    </div>
  );
}

function StatusBadge({ status, showcase }) {
  if (showcase) return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] tracking-[0.2em] uppercase gradient-crimson text-white"><Sparkles className="w-3 h-3" /> Featured</span>;
  const map = { approved: { c: 'bg-green-500/20 text-green-300', icon: CheckCircle2, label: 'Approved' }, rejected: { c: 'bg-red-500/20 text-red-300', icon: XCircle, label: 'Rejected' }, pending: { c: 'bg-amber-500/20 text-amber-300', icon: Clock, label: 'Pending' } };
  const cfg = map[status] || map.pending;
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] tracking-[0.2em] uppercase ${cfg.c}`}><cfg.icon className="w-3 h-3" />{cfg.label}</span>;
}

function Field({ label, value, onChange, type='text', textarea, required }) {
  return (
    <label className="block">
      <span className="text-xs tracking-[0.25em] text-white/50 uppercase">{label}</span>
      {textarea ? (
        <textarea required={required} rows={3} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50" />
      ) : (
        <input required={required} type={type} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50" />
      )}
    </label>
  );
}
