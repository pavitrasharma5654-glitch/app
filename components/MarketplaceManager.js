'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Plus, Trash2, Edit3, Save, X, ShoppingBag, Loader2, Power, PowerOff, ExternalLink, Upload, Image as ImageIcon, Library, Check } from 'lucide-react';

export default function MarketplaceManager({ token }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // product or 'new'

  const headers = () => ({ Authorization: `Bearer ${token}` });

  const load = async () => {
    try {
      const r = await fetch('/api/admin/marketplace', { headers: headers() });
      const d = await r.json();
      setProducts(d.items || []);
    } catch { /* noop */ }
    finally { setLoading(false); }
  };

  useEffect(() => { if (token) load(); /* eslint-disable-next-line */ }, [token]);

  const remove = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    const r = await fetch(`/api/admin/marketplace/${id}`, { method: 'DELETE', headers: headers() });
    if (r.ok) { toast.success('Deleted'); load(); }
    else toast.error('Failed');
  };

  const toggleActive = async (p) => {
    const r = await fetch(`/api/admin/marketplace/${p.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', ...headers() },
      body: JSON.stringify({ active: !(p.active !== false) }),
    });
    if (r.ok) { toast.success(p.active !== false ? 'Disabled' : 'Enabled'); load(); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="font-serif text-3xl gradient-text-metal flex items-center gap-2"><ShoppingBag className="w-6 h-6" /> Marketplace</h2>
          <p className="text-white/55 text-sm mt-1">Products students can redeem with XP. 50 XP = 10% off, max 350 XP = 70% off on a single product.</p>
        </div>
        <button onClick={() => setEditing('new')} className="px-5 py-2.5 rounded-full gradient-crimson glow-crimson-sm text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-red-400" /></div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-white/40">No products yet. Add the first one.</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((p) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`glass-strong rounded-2xl border ${p.active !== false ? 'border-white/10' : 'border-white/5 opacity-60'} overflow-hidden`}>
              {p.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.imageUrl} alt={p.name} className="w-full aspect-video object-cover bg-black" />
              ) : (
                <div className="w-full aspect-video bg-gradient-to-br from-red-950/40 to-black flex items-center justify-center text-white/20"><ShoppingBag className="w-12 h-12" /></div>
              )}
              <div className="p-5">
                <div className="flex items-center justify-between mb-2 gap-2">
                  <h3 className="font-serif text-xl text-white truncate">{p.name}</h3>
                  <span className="text-xs px-2 py-0.5 rounded-full glass border border-red-500/20 text-red-300 capitalize shrink-0">{p.category}</span>
                </div>
                {p.description && <p className="text-sm text-white/60 line-clamp-2 mb-3">{p.description}</p>}
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-[10px] tracking-[0.25em] text-white/40 uppercase">MRP</div>
                    <div className="font-serif text-2xl gradient-text-crimson">₹{p.mrp}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] tracking-[0.25em] text-white/40 uppercase">Stock</div>
                    <div className="text-sm text-white/80">{p.stock === -1 ? '∞' : p.stock}</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setEditing(p)} className="flex-1 px-3 py-2 rounded-full glass border border-white/10 hover:border-red-500/30 text-xs flex items-center justify-center gap-1.5"><Edit3 className="w-3.5 h-3.5" /> Edit</button>
                  <button onClick={() => toggleActive(p)} className={`px-3 py-2 rounded-full glass border ${p.active !== false ? 'border-amber-500/30 text-amber-300' : 'border-emerald-500/30 text-emerald-300'} text-xs flex items-center gap-1.5`}>
                    {p.active !== false ? <PowerOff className="w-3.5 h-3.5" /> : <Power className="w-3.5 h-3.5" />}
                  </button>
                  <button onClick={() => remove(p.id, p.name)} className="px-3 py-2 rounded-full glass border border-red-500/30 text-red-300 hover:bg-red-500/10 text-xs"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {editing && <ProductEditor token={token} product={editing === 'new' ? null : editing} onClose={() => { setEditing(null); load(); }} />}
    </div>
  );
}

function ProductEditor({ token, product, onClose }) {
  const [form, setForm] = useState({
    name: product?.name || '',
    description: product?.description || '',
    mrp: product?.mrp || 1000,
    category: product?.category || 'merch',
    imageUrl: product?.imageUrl || '',
    stock: product?.stock === undefined ? -1 : product.stock,
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.name || !form.mrp) { toast.error('Name and MRP required'); return; }
    setSaving(true);
    try {
      const url = product ? `/api/admin/marketplace/${product.id}` : '/api/admin/marketplace';
      const method = product ? 'PATCH' : 'POST';
      const r = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...form, mrp: Number(form.mrp), stock: Number(form.stock) }),
      });
      if (r.ok) { toast.success(product ? 'Updated' : 'Created'); onClose(); }
      else { const d = await r.json(); toast.error(d.error || 'Failed'); }
    } catch { toast.error('Network error'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} onClick={(e) => e.stopPropagation()} className="glass-strong rounded-3xl border border-red-500/30 max-w-xl w-full p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-serif text-3xl gradient-text-metal">{product ? 'Edit Product' : 'New Product'}</h3>
          <button onClick={onClose} className="p-2 text-white/60 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="space-y-4">
          <Field label="Product Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <Field label="Description" value={form.description} onChange={(v) => setForm({ ...form, description: v })} textarea />
          <div className="grid grid-cols-2 gap-4">
            <Field label="MRP (₹)" type="number" value={form.mrp} onChange={(v) => setForm({ ...form, mrp: v })} />
            <Field label="Stock (-1 = unlimited)" type="number" value={form.stock} onChange={(v) => setForm({ ...form, stock: v })} />
          </div>
          <div>
            <label className="text-xs tracking-[0.25em] text-white/50 uppercase">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white">
              <option value="merch">Merchandise</option>
              <option value="course">Course Access</option>
              <option value="workshop">Workshop Pass</option>
              <option value="mentorship">Mentorship Session</option>
              <option value="scholarship">Scholarship</option>
              <option value="general">General</option>
            </select>
          </div>
          <Field label="Image URL (optional)" value={form.imageUrl} onChange={(v) => setForm({ ...form, imageUrl: v })} placeholder="https://... or use Upload / Library below" />
          <ImagePickerSection token={token} imageUrl={form.imageUrl} setImageUrl={(u) => setForm({ ...form, imageUrl: u })} />
          <div className="flex gap-3 justify-end pt-4 border-t border-white/5">
            <button onClick={onClose} className="px-5 py-2.5 rounded-full glass border border-white/10 text-sm">Cancel</button>
            <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-full gradient-crimson glow-crimson-sm text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> {product ? 'Save' : 'Create'}</>}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', textarea = false, placeholder = '' }) {
  return (
    <label className="block">
      <span className="text-xs tracking-[0.25em] text-white/50 uppercase">{label}</span>
      {textarea ? (
        <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-red-500/50" />
      ) : (
        <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-red-500/50" />
      )}
    </label>
  );
}

function ImagePickerSection({ token, imageUrl, setImageUrl }) {
  const [uploading, setUploading] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const fileInputRef = useRef(null);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Max 5MB'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await fetch('/api/admin/product-images', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const d = await r.json();
      if (r.ok) {
        setImageUrl(d.url);
        toast.success('Image uploaded and set');
      } else {
        toast.error(d.error || 'Upload failed');
      }
    } catch { toast.error('Network error'); }
    finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleUpload} className="hidden" />
        <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="px-4 py-2 rounded-full glass border border-red-500/30 text-red-300 hover:bg-red-500/10 text-xs flex items-center gap-1.5 disabled:opacity-50">
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          {uploading ? 'Uploading...' : 'Upload New'}
        </button>
        <button type="button" onClick={() => setLibraryOpen(true)} className="px-4 py-2 rounded-full glass border border-white/10 hover:border-red-500/30 text-xs flex items-center gap-1.5">
          <Library className="w-3.5 h-3.5" /> Choose From Library
        </button>
        {imageUrl && (
          <button type="button" onClick={() => setImageUrl('')} className="px-4 py-2 rounded-full glass border border-white/10 text-white/60 hover:text-red-400 text-xs flex items-center gap-1.5">
            <X className="w-3.5 h-3.5" /> Clear
          </button>
        )}
      </div>
      {imageUrl && (
        <div className="mt-2 rounded-xl overflow-hidden border border-white/10 bg-black/30 aspect-video max-w-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt="preview" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.opacity = '0.3'; }} />
        </div>
      )}
      {libraryOpen && (
        <ImageLibraryModal token={token} onClose={() => setLibraryOpen(false)} onPick={(url) => { setImageUrl(url); setLibraryOpen(false); toast.success('Image selected from library'); }} />
      )}
    </div>
  );
}

function ImageLibraryModal({ token, onClose, onPick }) {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/admin/product-images', { headers: { Authorization: `Bearer ${token}` } });
      const d = await r.json();
      setImages(d.items || []);
    } catch { /* noop */ }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Max 5MB'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await fetch('/api/admin/product-images', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
      const d = await r.json();
      if (r.ok) { toast.success('Uploaded to library'); load(); }
      else toast.error(d.error || 'Upload failed');
    } catch { toast.error('Network error'); }
    finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this image from the library? Products using it will show a broken image.')) return;
    const r = await fetch(`/api/admin/product-images/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (r.ok) { toast.success('Deleted'); load(); }
    else toast.error('Failed');
  };

  return (
    <div className="fixed inset-0 z-[10010] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} onClick={(e) => e.stopPropagation()} className="glass-strong rounded-3xl border border-red-500/30 max-w-4xl w-full p-6 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <div>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-1">— PRODUCT LIBRARY</div>
            <h3 className="font-serif text-2xl gradient-text-metal">Choose or Upload Image</h3>
          </div>
          <div className="flex gap-2">
            <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={upload} className="hidden" />
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="px-4 py-2 rounded-full gradient-crimson glow-crimson-sm text-xs flex items-center gap-1.5 disabled:opacity-50">
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              Upload New
            </button>
            <button type="button" onClick={onClose} className="p-2 text-white/60 hover:text-white"><X className="w-5 h-5" /></button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-red-400" /></div>
        ) : images.length === 0 ? (
          <div className="text-center py-20 text-white/50">
            <ImageIcon className="w-12 h-12 mx-auto mb-3 text-white/20" />
            <p className="text-sm">Library is empty. Upload the first product image.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {images.map((img) => (
              <div key={img.id} className="relative group rounded-xl overflow-hidden border border-white/10 hover:border-red-500/40 aspect-square bg-black/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.filename} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                  <button type="button" onClick={() => onPick(img.url)} className="px-3 py-1.5 rounded-full gradient-crimson text-xs flex items-center gap-1.5"><Check className="w-3.5 h-3.5" /> Use</button>
                  <button type="button" onClick={() => remove(img.id)} className="p-1.5 rounded-full glass border border-red-500/30 text-red-300"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-1">
                  <div className="text-[10px] text-white/70 truncate">{img.filename}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
