'use client';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Upload, Loader2, ArrowRight, Sparkles, Trophy, Video, Mic, Lightbulb, Users, Lock, Shield } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

const submitTypes = [
  { icon: Trophy, title: 'Scholarship Entry', desc: 'Your shot at the MØMÉ scholarship stage.' },
  { icon: Mic, title: 'Public Speaking', desc: 'Showcase your voice, ideas, and stage presence.' },
  { icon: Lightbulb, title: 'Innovation Project', desc: 'Pitch a venture, prototype, or research piece.' },
  { icon: Users, title: 'Workshop Recap', desc: 'Document a class, workshop, or event.' },
];

export default function Submit() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [videos, setVideos] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', category: 'scholarship' });
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileRef = useRef(null);

  useEffect(() => {
    try {
      const t = localStorage.getItem('mome_token');
      const u = localStorage.getItem('mome_user');
      if (t && u) { setToken(t); setUser(JSON.parse(u)); }
    } catch {}
  }, []);

  useEffect(() => {
    if (token && user && ['teacher', 'student'].includes(user.role)) {
      fetch('/api/videos', { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json()).then(d => setVideos(d.items || [])).catch(() => {});
    }
  }, [token, user]);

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
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else { try { reject(JSON.parse(xhr.responseText).error); } catch { reject('Upload failed'); } }
        };
        xhr.onerror = () => reject('Network error');
        xhr.send(fd);
      });
      toast.success('Submission received. The MØMÉ team has been notified.');
      setForm({ title: '', description: '', category: 'scholarship' });
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      const refreshed = await fetch('/api/videos', { headers: { Authorization: `Bearer ${token}` } });
      const data = await refreshed.json();
      setVideos(data.items || []);
    } catch (e) { toast.error(String(e) || 'Upload failed'); }
    finally { setUploading(false); setProgress(0); }
  };

  const isCreator = user && ['teacher', 'student'].includes(user.role);
  const isStaff = user && ['super_admin', 'admin', 'expert'].includes(user.role);

  return (
    <div className="bg-black text-white min-h-screen">
      <Navbar />

      {/* HERO */}
      <section className="relative pt-40 pb-20 px-6 bg-cinematic noise">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-crimson-glow opacity-40 pointer-events-none" />
        <div className="relative max-w-6xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 mb-6 rounded-full glass border border-red-500/30">
              <Upload className="w-3 h-3 text-red-400" />
              <span className="text-xs tracking-[0.3em] text-red-300">FOR STUDENTS &amp; TEACHERS</span>
            </div>
            <h1 className="font-serif text-6xl md:text-8xl gradient-text-crimson text-glow leading-[0.95]">Submit Your Work.</h1>
            <p className="font-serif text-xl md:text-2xl text-white/80 mt-6 italic">Be seen. Be heard. Be selected.</p>
            <p className="text-white/65 mt-6 max-w-2xl text-lg leading-relaxed">
              Upload your videos directly to the MØMÉ team. Workshop recordings, scholarship entries, competitions, and presentations all welcome. Outstanding submissions are featured publicly on our Showcase.
            </p>
          </motion.div>
        </div>
      </section>

      {/* TYPES */}
      <section className="px-6 pb-12">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {submitTypes.map((t, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
              className="p-6 rounded-2xl glass border border-white/5 hover:border-red-500/30 transition"
            >
              <t.icon className="w-6 h-6 text-red-400 mb-3" />
              <h3 className="font-serif text-lg mb-1">{t.title}</h3>
              <p className="text-white/55 text-xs leading-relaxed">{t.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* MAIN PANEL */}
      <section className="px-6 pb-24">
        <div className="max-w-6xl mx-auto">
          {!user && (
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-strong rounded-3xl p-10 md:p-14 border border-red-500/20 gradient-border text-center max-w-2xl mx-auto">
              <Lock className="w-12 h-12 text-red-400 mx-auto mb-6" />
              <h2 className="font-serif text-4xl gradient-text-metal mb-3">Sign in to submit.</h2>
              <p className="text-white/60 mb-8 max-w-md mx-auto">Only verified students and teachers can submit videos. Create your free MØMÉ account to begin.</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href="/signup" className="btn-premium px-7 py-3 rounded-full gradient-crimson glow-crimson-sm inline-flex items-center justify-center gap-2">
                  Create an account <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/login" className="btn-premium px-7 py-3 rounded-full glass border border-white/10 hover:border-red-500/40 inline-flex items-center justify-center gap-2">
                  Sign in
                </Link>
              </div>
              <p className="text-xs text-white/40 mt-6">By submitting you agree that your work may be reviewed and, if selected, featured publicly on the MØMÉ Showcase.</p>
            </motion.div>
          )}

          {isStaff && (
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="glass-strong rounded-3xl p-10 md:p-14 border border-red-500/20 text-center max-w-2xl mx-auto">
              <Shield className="w-12 h-12 text-red-400 mx-auto mb-6" />
              <h2 className="font-serif text-4xl gradient-text-metal mb-3">You manage submissions.</h2>
              <p className="text-white/60 mb-8 max-w-md mx-auto">Staff accounts review and curate submissions from the admin dashboard. The submission form is reserved for students and teachers.</p>
              <Link href="/admin" className="btn-premium inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full gradient-crimson glow-crimson-sm">
                Open Admin Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>
          )}

          {isCreator && (
            <div className="grid lg:grid-cols-5 gap-8">
              {/* Upload form */}
              <div className="lg:col-span-2">
                <div className="glass-strong rounded-2xl p-8 border border-red-500/20 gradient-border sticky top-28">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl gradient-crimson flex items-center justify-center"><Upload className="w-5 h-5 text-white" /></div>
                    <div>
                      <h2 className="font-serif text-2xl">New Submission</h2>
                      <p className="text-xs text-white/50">MP4 · WebM · MOV · max 200MB</p>
                    </div>
                  </div>
                  <form onSubmit={upload} className="space-y-4">
                    <Field label="Title" value={form.title} onChange={(v) => setForm({...form, title: v})} required />
                    <label className="block">
                      <span className="text-xs tracking-[0.25em] text-white/50 uppercase">Category</span>
                      <select value={form.category} onChange={(e) => setForm({...form, category: e.target.value})} className="mt-2 w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50">
                        <option value="scholarship">Scholarship Entry</option>
                        <option value="competition">Competition</option>
                        <option value="achievement">Achievement</option>
                        <option value="presentation">Presentation</option>
                        <option value="workshop">Workshop</option>
                        <option value="event">Event Recording</option>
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
                      {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Submit to MØMÉ <Upload className="w-4 h-4" /></>}
                    </button>
                    <p className="text-[10px] text-white/40 leading-relaxed text-center pt-2">
                      Your submission is reviewed by the MØMÉ team. Outstanding entries are featured publicly on the Showcase page.
                    </p>
                  </form>
                </div>
              </div>

              {/* My submissions */}
              <div className="lg:col-span-3">
                <div className="flex items-center gap-3 mb-6">
                  <Video className="w-5 h-5 text-red-400" />
                  <h2 className="font-serif text-2xl">My Submissions ({videos.length})</h2>
                </div>
                {videos.length === 0 ? (
                  <div className="glass rounded-2xl border border-white/5 p-12 text-center">
                    <Sparkles className="w-10 h-10 text-red-400/40 mx-auto mb-4" />
                    <p className="text-white/50">You have not submitted any videos yet. Use the form on the left to begin.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {videos.map(v => (
                      <div key={v.id} className="glass rounded-2xl border border-white/5 p-5 hover:border-red-500/30 transition">
                        <div className="flex items-start justify-between gap-4 flex-wrap">
                          <div className="flex-1 min-w-[200px]">
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                              <span className="text-[10px] tracking-[0.25em] uppercase text-red-400">{v.category}</span>
                              <StatusBadge status={v.status} showcase={v.isShowcase} />
                            </div>
                            <h3 className="font-serif text-lg">{v.title}</h3>
                            {v.description && <p className="text-white/55 text-sm mt-1">{v.description}</p>}
                            <div className="text-xs text-white/40 mt-2">{(v.size / (1024*1024)).toFixed(1)} MB · {new Date(v.createdAt).toLocaleString()}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                    <div className="text-center pt-4">
                      <Link href="/dashboard" className="text-sm text-red-400 hover:text-red-300 inline-flex items-center gap-1">
                        Open the full studio <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}

function StatusBadge({ status, showcase }) {
  if (showcase) return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] tracking-[0.2em] uppercase gradient-crimson text-white">FEATURED LIVE</span>;
  const map = {
    approved: { c: 'bg-green-500/20 text-green-300', label: 'Approved' },
    rejected: { c: 'bg-red-500/20 text-red-300', label: 'Rejected' },
    pending: { c: 'bg-amber-500/20 text-amber-300', label: 'Under Review' },
  };
  const cfg = map[status] || map.pending;
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] tracking-[0.2em] uppercase ${cfg.c}`}>{cfg.label}</span>;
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
