'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { toast } from 'sonner';
import { ShoppingBag, Sparkles, Loader2, Tag, Check, X, Award, Coins, TrendingDown, AlertCircle } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

const DISCOUNT_TIERS = [
  { xp: 50, percent: 10 },
  { xp: 100, percent: 20 },
  { xp: 150, percent: 30 },
  { xp: 200, percent: 40 },
  { xp: 250, percent: 50 },
  { xp: 300, percent: 60 },
  { xp: 350, percent: 70 },
];

export default function Marketplace() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [myXp, setMyXp] = useState(0);
  const [redeeming, setRedeeming] = useState(null); // product
  const [voucher, setVoucher] = useState(null); // last successful redemption

  useEffect(() => {
    const t = localStorage.getItem('mome_token');
    const u = localStorage.getItem('mome_user');
    if (t && u) {
      setToken(t);
      try { setUser(JSON.parse(u)); } catch { /* noop */ }
      fetch('/api/me/xp', { headers: { Authorization: `Bearer ${t}` } })
        .then((r) => r.json())
        .then((d) => setMyXp(d.xp || 0))
        .catch(() => { /* noop */ });
    }
    fetch('/api/marketplace/products').then((r) => r.json()).then((d) => setProducts(d.items || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-black text-white min-h-screen">
      <Navbar />

      <section className="relative pt-40 pb-20 px-6 bg-cinematic noise">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative max-w-6xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-6">— REWARDS BAZAAR</div>
            <h1 className="font-serif text-6xl md:text-8xl gradient-text-crimson text-glow">Marketplace</h1>
            <p className="text-white/70 mt-6 max-w-2xl mx-auto text-lg leading-relaxed">
              Spend the XP you have earned. Every 50 XP unlocks <span className="text-red-300">10%</span> off — up to <span className="text-red-300">70%</span> off any product with 350 XP.
            </p>
            {user?.role === 'student' && (
              <div className="mt-8 inline-flex items-center gap-3 glass-strong px-6 py-3 rounded-full border border-red-500/30">
                <Coins className="w-5 h-5 text-red-400" />
                <span className="text-xs tracking-[0.3em] text-white/50 uppercase">Your XP</span>
                <span className="font-serif text-2xl gradient-text-crimson">{myXp.toLocaleString()}</span>
              </div>
            )}
            {!user && (
              <div className="mt-8">
                <Link href="/login" className="inline-flex px-6 py-3 rounded-full gradient-crimson glow-crimson-sm text-sm">Sign in to redeem</Link>
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Discount tiers visual */}
      <section className="py-12 px-6 border-y border-white/5 bg-gradient-to-b from-red-950/10 to-transparent">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <div className="text-xs tracking-[0.4em] text-red-400 mb-2">— THE LADDER</div>
            <h2 className="font-serif text-3xl gradient-text-metal">Discount Tiers</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-7 gap-3">
            {DISCOUNT_TIERS.map((t, i) => (
              <motion.div key={t.xp} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className={`glass-strong rounded-2xl p-4 border ${myXp >= t.xp ? 'border-red-500/30' : 'border-white/5 opacity-60'} text-center`}>
                <div className="font-serif text-2xl gradient-text-crimson">{t.percent}%</div>
                <div className="text-[10px] tracking-[0.25em] text-white/40 uppercase mt-1">{t.xp} XP</div>
                {myXp >= t.xp && <Check className="w-4 h-4 text-emerald-400 mx-auto mt-2" />}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 px-6">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-red-400" /></div>
          ) : products.length === 0 ? (
            <div className="text-center py-20 text-white/40">
              <ShoppingBag className="w-12 h-12 mx-auto mb-4 text-white/20" />
              <p>The marketplace is being curated. Check back soon.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} myXp={myXp} canRedeem={user?.role === 'student'} onRedeem={() => setRedeeming(p)} />
              ))}
            </div>
          )}
        </div>
      </section>

      {redeeming && (
        <RedeemModal
          product={redeeming}
          token={token}
          myXp={myXp}
          onClose={() => setRedeeming(null)}
          onSuccess={(r) => { setVoucher(r); setRedeeming(null); setMyXp((x) => x - r.xpSpent); }}
        />
      )}

      {voucher && <VoucherModal voucher={voucher} onClose={() => setVoucher(null)} />}

      <Footer />
    </div>
  );
}

function ProductCard({ product, myXp, canRedeem, onRedeem }) {
  const maxXp = Math.min(350, Math.floor(myXp / 50) * 50);
  const maxDiscount = (maxXp / 50) * 10;
  const bestPrice = Math.round(product.mrp * (1 - maxDiscount / 100));
  return (
    <motion.div whileHover={{ y: -4 }} className="glass-strong rounded-3xl border border-white/10 overflow-hidden hover:border-red-500/30 transition">
      {product.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.imageUrl} alt={product.name} className="w-full aspect-video object-cover bg-black" />
      ) : (
        <div className="w-full aspect-video bg-gradient-to-br from-red-950/40 to-black flex items-center justify-center text-white/20"><ShoppingBag className="w-12 h-12" /></div>
      )}
      <div className="p-6">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h3 className="font-serif text-2xl text-white truncate">{product.name}</h3>
          <span className="text-[10px] tracking-[0.2em] uppercase glass border border-red-500/20 text-red-300 px-2 py-1 rounded-full shrink-0">{product.category}</span>
        </div>
        {product.description && <p className="text-sm text-white/60 mb-4 line-clamp-3">{product.description}</p>}
        <div className="flex items-end justify-between mb-4">
          <div>
            <div className="text-[10px] tracking-[0.25em] text-white/40 uppercase">MRP</div>
            <div className="font-serif text-3xl gradient-text-crimson">₹{product.mrp.toLocaleString()}</div>
          </div>
          {canRedeem && maxXp > 0 && (
            <div className="text-right">
              <div className="text-[10px] tracking-[0.25em] text-emerald-300 uppercase">Your Best</div>
              <div className="font-serif text-2xl text-emerald-300">₹{bestPrice.toLocaleString()}</div>
              <div className="text-[10px] text-white/40">−{maxDiscount}% with {maxXp} XP</div>
            </div>
          )}
        </div>
        {canRedeem ? (
          <button onClick={onRedeem} disabled={myXp < 50 || product.stock === 0} className="w-full px-5 py-3 rounded-full gradient-crimson glow-crimson-sm text-sm flex items-center justify-center gap-2 disabled:opacity-40">
            <Sparkles className="w-4 h-4" /> {product.stock === 0 ? 'Out of stock' : myXp < 50 ? 'Need at least 50 XP' : 'Redeem with XP'}
          </button>
        ) : (
          <Link href="/login" className="block w-full px-5 py-3 rounded-full glass border border-white/10 text-sm text-center text-white/70 hover:border-red-500/30">Sign in as student to redeem</Link>
        )}
      </div>
    </motion.div>
  );
}

function RedeemModal({ product, token, myXp, onClose, onSuccess }) {
  const [selectedXp, setSelectedXp] = useState(Math.min(50, Math.floor(myXp / 50) * 50) || 50);
  const [submitting, setSubmitting] = useState(false);
  const discount = (selectedXp / 50) * 10;
  const finalPrice = Math.round(product.mrp * (1 - discount / 100));
  const savings = product.mrp - finalPrice;

  const submit = async () => {
    setSubmitting(true);
    try {
      const r = await fetch('/api/marketplace/redeem', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ productId: product.id, xpSpent: selectedXp }),
      });
      const d = await r.json();
      if (r.ok) { toast.success(`Voucher created: ${d.redemption.code}`); onSuccess(d.redemption); }
      else toast.error(d.error || 'Failed to redeem');
    } catch { toast.error('Network error'); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} onClick={(e) => e.stopPropagation()} className="glass-strong rounded-3xl border border-red-500/30 max-w-lg w-full p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-2">— REDEEM XP</div>
            <h3 className="font-serif text-3xl gradient-text-metal">{product.name}</h3>
            <p className="text-white/55 text-sm mt-1">MRP ₹{product.mrp.toLocaleString()} · Your XP {myXp.toLocaleString()}</p>
          </div>
          <button onClick={onClose} className="p-2 text-white/60 hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        <div className="space-y-5">
          <div>
            <label className="text-xs tracking-[0.25em] text-white/50 uppercase mb-3 block">Spend XP</label>
            <div className="grid grid-cols-4 gap-2">
              {DISCOUNT_TIERS.map((t) => (
                <button key={t.xp} onClick={() => setSelectedXp(t.xp)} disabled={myXp < t.xp} className={`p-3 rounded-xl border text-center transition disabled:opacity-30 disabled:cursor-not-allowed ${selectedXp === t.xp ? 'gradient-crimson text-white border-transparent ring-2 ring-white/20' : 'glass border-white/10 hover:border-red-500/30'}`}>
                  <div className="text-xs">{t.xp} XP</div>
                  <div className="font-serif text-lg">{t.percent}%</div>
                </button>
              ))}
            </div>
          </div>

          <div className="glass-strong rounded-2xl border border-red-500/20 p-5">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-[10px] tracking-[0.2em] text-white/40 uppercase">MRP</div>
                <div className="font-serif text-2xl text-white/60 line-through">₹{product.mrp.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] tracking-[0.2em] text-red-300 uppercase">Discount</div>
                <div className="font-serif text-2xl gradient-text-crimson">−{discount}%</div>
                <div className="text-[10px] text-white/40">−{selectedXp} XP</div>
              </div>
              <div>
                <div className="text-[10px] tracking-[0.2em] text-emerald-300 uppercase">You Pay</div>
                <div className="font-serif text-3xl text-emerald-300">₹{finalPrice.toLocaleString()}</div>
              </div>
            </div>
            <div className="text-center mt-3 text-xs text-white/50">You save ₹{savings.toLocaleString()}</div>
          </div>

          {myXp < selectedXp && (
            <div className="flex items-center gap-2 text-amber-300 text-xs bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4" /> You don&apos;t have enough XP for this tier.
            </div>
          )}

          <div className="flex gap-3 justify-end pt-2">
            <button onClick={onClose} className="px-5 py-2.5 rounded-full glass border border-white/10 text-sm">Cancel</button>
            <button onClick={submit} disabled={submitting || myXp < selectedXp} className="px-6 py-2.5 rounded-full gradient-crimson glow-crimson-sm text-sm flex items-center gap-2 disabled:opacity-50">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Sparkles className="w-4 h-4" /> Confirm Redemption</>}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function VoucherModal({ voucher, onClose }) {
  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.9, rotate: -3 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} onClick={(e) => e.stopPropagation()} className="glass-strong rounded-3xl border-2 border-red-500/40 max-w-md w-full p-10 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 via-transparent to-red-500/10" />
        <Sparkles className="w-12 h-12 text-red-400 mx-auto mb-4 relative" />
        <div className="text-xs tracking-[0.4em] text-red-400 mb-2 relative">— SUCCESS</div>
        <h3 className="font-serif text-3xl gradient-text-metal mb-2 relative">Voucher Issued</h3>
        <p className="text-white/55 text-sm relative">{voucher.productName}</p>

        <div className="my-6 py-5 px-4 bg-black/40 rounded-2xl border border-red-500/30 relative">
          <div className="text-[10px] tracking-[0.4em] text-white/40 uppercase mb-2">Your Code</div>
          <div className="font-mono text-3xl gradient-text-crimson tracking-[0.2em]">{voucher.code}</div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center mb-6 relative">
          <div><div className="text-[10px] tracking-[0.2em] text-white/40 uppercase">XP</div><div className="font-serif text-xl">{voucher.xpSpent}</div></div>
          <div><div className="text-[10px] tracking-[0.2em] text-red-300 uppercase">Discount</div><div className="font-serif text-xl gradient-text-crimson">−{voucher.discountPercent}%</div></div>
          <div><div className="text-[10px] tracking-[0.2em] text-emerald-300 uppercase">You Pay</div><div className="font-serif text-xl text-emerald-300">₹{voucher.finalPrice}</div></div>
        </div>

        <p className="text-xs text-white/40 relative mb-4">Save this code. Show it at checkout or to the MØMÉ team to claim your product.</p>
        <button onClick={onClose} className="w-full px-5 py-3 rounded-full gradient-crimson glow-crimson-sm text-sm relative">Close</button>
      </motion.div>
    </div>
  );
}
