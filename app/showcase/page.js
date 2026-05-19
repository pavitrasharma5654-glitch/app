'use client';
import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Trophy, Play, Plus, Loader2, X, Upload, Star, Sparkles, Trash2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function Showcase() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [playingId, setPlayingId] = useState(null);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [showUpload, setShowUpload] = useState(false);

  useEffect(() => {
    try {
      const t = localStorage.getItem('mome_token');
      const u = localStorage.getItem('mome_user');
      if (t && u) { setToken(t); setUser(JSON.parse(u)); }
    } catch {}
    load();
  }, []);

  const load = () => {
    fetch('/api/videos/showcase').then(r => r.json()).then(d => { setVideos(d.items || []); setLoading(false); }).catch(() => setLoading(false));
  };

  const removeVideo = async (id) => {
    if (!confirm('Remove this video from the public showcase? The file will be deleted.')) return;
    const res = await fetch(`/api/admin/videos/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) { toast.success('Video removed'); load(); }
    else toast.error('Failed to remove');
  };

  const isSuper = user?.role === 'super_admin';

  return (
    <div className="bg-black text-white min-h-screen">
      <Navbar />
      <section className="relative pt-40 pb-16 px-6 bg-cinematic noise">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-crimson-glow opacity-40 pointer-events-none" />
        <div className="relative max-w-6xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 mb-6 rounded-full glass border border-red-500/30">
              <Trophy className="w-3 h-3 text-red-400" />
              <span className="text-xs tracking-[0.3em] text-red-300">SCHOLARSHIP WINNERS</span>
            </div>
            <h1 className="font-serif text-6xl md:text-8xl gradient-text-crimson text-glow leading-[0.95]">Showcase</h1>
            <p className="font-serif text-xl md:text-2xl text-white/80 mt-4 italic">Voices of the future. Honoured today.</p>
            <p className="text-white/55 mt-6 max-w-2xl mx-auto text-lg leading-relaxed">
              A curated stage for the most extraordinary student work selected by MØMÉ. Watch the next generation lead, create and inspire.
            </p>
            {isSuper && (
              <button onClick={() => setShowUpload(true)} className="mt-10 btn-premium inline-flex items-center gap-2 px-7 py-3 rounded-full gradient-crimson glow-crimson-sm">
                <Plus className="w-4 h-4" /> Add Featured Video
              </button>
            )}
          </motion.div>
        </div>
      </section>

      <section className="px-6 pb-24">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-red-400" /></div>
          ) : videos.length === 0 ? (
            <div className="text-center py-20">
              <Sparkles className="w-12 h-12 text-red-400/40 mx-auto mb-4" />
              <h3 className="font-serif text-3xl text-white/80 mb-2">The stage awaits.</h3>
              <p className="text-white/40 max-w-md mx-auto">Featured scholarship winning submissions will appear here. Curated personally by MØMÉ.</p>
              {isSuper && <button onClick={() => setShowUpload(true)} className="mt-6 px-6 py-2.5 rounded-full gradient-crimson text-white text-sm inline-flex items-center gap-2"><Plus className="w-4 h-4" /> Upload the first one</button>}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {videos.map((v, i) => (
                <motion.div
                  key={v.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.05 }}
                  className="group glass-strong rounded-2xl border border-red-500/20 overflow-hidden hover:border-red-500/50 transition"
                >
                  <div className="relative aspect-video bg-black overflow-hidden">
                    {playingId === v.id ? (
                      <video controls autoPlay className="w-full h-full" src={`/api/videos/${v.id}/stream`} />
                    ) : (
                      <button onClick={() => setPlayingId(v.id)} className="absolute inset-0 flex items-center justify-center gradient-crimson opacity-90 group-hover:opacity-100 transition">
                        <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition shadow-2xl">
                          <Play className="w-8 h-8 text-white ml-1" fill="white" />
                        </div>
                      </button>
                    )}
                    {isSuper && (
                      <button onClick={() => removeVideo(v.id)} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm border border-white/10 flex items-center justify-center text-white/80 hover:text-red-300 hover:border-red-500/50 transition" aria-label="Remove">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="p-6">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="text-[10px] tracking-[0.25em] uppercase text-red-400">{v.category}</span>
                      <span className="text-[10px] tracking-[0.25em] uppercase gradient-crimson text-white px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                        <Star className="w-2.5 h-2.5" /> Featured
                      </span>
                    </div>
                    <h3 className="font-serif text-2xl text-white">{v.title}</h3>
                    {v.description && <p className="text-white/55 text-sm mt-2 line-clamp-2">{v.description}</p>}
                    <div className="text-xs text-white/40 mt-3 flex flex-wrap gap-x-3">
                      <span>By {v.studentName || v.uploaderName}</span>
                      {v.schoolName && <span>· {v.schoolName}</span>}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {showUpload && isSuper && <UploadModal token={token} onClose={() => setShowUpload(false)} onSuccess={load} />}
      <Footer />
    </div>
  );
}

function UploadModal({ token, onClose, onSuccess }) {
  const [form, setForm] = useState({ title: '', description: '', category: 'scholarship', studentName: '', schoolName: '' });
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!file) { toast.error('Choose a video file'); return; }
    if (!form.title.trim()) { toast.error('Enter a title'); return; }
    if (file.size > 200 * 1024 * 1024) { toast.error('File exceeds 200MB'); return; }
    setUploading(true); setProgress(0);
    try {
      const fd = new FormData();
      fd.append('file', file);
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/admin/videos/upload');
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100)); };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else { try { reject(JSON.parse(xhr.responseText).error); } catch { reject('Upload failed'); } }
        };
        xhr.onerror = () => reject('Network error');
        xhr.send(fd);
      });
      toast.success('Featured video published.');
      onSuccess(); onClose();
    } catch (e) { toast.error(String(e) || 'Upload failed'); }
    finally { setUploading(false); }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-strong rounded-3xl border border-red-500/30 max-w-2xl w-full p-8 md:p-10 my-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-2">— FEATURE A WINNER</div>
            <h3 className="font-serif text-3xl gradient-text-metal">Add to the Showcase</h3>
          </div>
          <button onClick={onClose} className="p-2 text-white/60 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Video Title" value={form.title} onChange={(v) => setForm({...form, title: v})} required />
            <label className="block">
              <span className="text-xs tracking-[0.25em] text-white/50 uppercase">Category</span>
              <select value={form.category} onChange={(e) => setForm({...form, category: e.target.value})} className="mt-2 w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500/50">
                <option value="scholarship">Scholarship Winner</option>
                <option value="competition">Competition</option>
                <option value="achievement">Achievement</option>
                <option value="presentation">Presentation</option>
                <option value="workshop">Workshop</option>
              </select>
            </label>
            <Field label="Student Name" value={form.studentName} onChange={(v) => setForm({...form, studentName: v})} />
            <Field label="School Name" value={form.schoolName} onChange={(v) => setForm({...form, schoolName: v})} />
          </div>
          <Field label="Description" textarea value={form.description} onChange={(v) => setForm({...form, description: v})} />
          <label className="block">
            <span className="text-xs tracking-[0.25em] text-white/50 uppercase">Video File (MP4, WebM, MOV · max 200MB)</span>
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
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-full glass border border-white/10 text-sm">Cancel</button>
            <button type="submit" disabled={uploading} className="px-7 py-2.5 rounded-full gradient-crimson glow-crimson-sm flex items-center gap-2 disabled:opacity-50">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Upload className="w-4 h-4" /> Publish Featured</>}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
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
