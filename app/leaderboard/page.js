'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Trophy, Crown, Medal, Users as UsersIcon, Globe, School, Sparkles, Loader2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function Leaderboard() {
  const [tab, setTab] = useState('global');
  const [data, setData] = useState({ items: [] });
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState('');

  useEffect(() => {
    setLoading(true);
    const url = tab === 'groups' ? '/api/groups/leaderboard' : `/api/leaderboard?scope=${tab}${school ? `&school=${encodeURIComponent(school)}` : ''}`;
    fetch(url).then(r => r.json()).then(d => {
      if (tab === 'groups') setGroups(d.items || []);
      else setData(d);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [tab, school]);

  const items = tab === 'groups' ? groups : (data.items || []);

  return (
    <div className="bg-black text-white min-h-screen">
      <Navbar />
      <section className="relative pt-40 pb-16 px-6 bg-cinematic noise">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative max-w-6xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 mb-6 rounded-full glass border border-red-500/30">
              <Trophy className="w-3 h-3 text-red-400" />
              <span className="text-xs tracking-[0.3em] text-red-300">LEADERBOARD</span>
            </div>
            <h1 className="font-serif text-6xl md:text-8xl gradient-text-crimson text-glow leading-[0.95]">Hall of Effort</h1>
            <p className="font-serif text-xl text-white/80 mt-4 italic">Where excellence is measured.</p>
          </motion.div>
        </div>
      </section>

      <section className="px-6 pb-24">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-wrap gap-2 mb-6 justify-center">
            {[
              { id: 'global', label: 'Global', icon: Globe },
              { id: 'school', label: 'By School', icon: School },
              { id: 'groups', label: 'Groups', icon: UsersIcon },
            ].map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} className={`px-5 py-2.5 rounded-full text-sm flex items-center gap-2 transition ${tab === t.id ? 'gradient-crimson text-white' : 'glass border border-white/10 text-white/70 hover:border-red-500/30'}`}>
                <t.icon className="w-4 h-4" /> {t.label}
              </button>
            ))}
          </div>

          {tab === 'school' && (
            <div className="mb-6 flex justify-center">
              <input value={school} onChange={(e) => setSchool(e.target.value)} placeholder="Filter by school name..." className="w-full max-w-md bg-white/5 border border-white/10 rounded-full px-5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500/50" />
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-red-400" /></div>
          ) : items.length === 0 ? (
            <div className="text-center py-20 glass rounded-2xl border border-white/5">
              <Sparkles className="w-12 h-12 text-red-400/40 mx-auto mb-4" />
              <p className="text-white/50">No entries yet. Be the first to earn XP.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {items.map((it, i) => {
                const RankIcon = i === 0 ? Crown : i === 1 || i === 2 ? Medal : null;
                return (
                  <motion.div
                    key={it.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className={`glass rounded-2xl border p-5 flex items-center gap-4 ${i < 3 ? 'border-red-500/30' : 'border-white/5'}`}
                  >
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center font-serif text-xl shrink-0 ${i === 0 ? 'gradient-crimson text-white glow-crimson-sm' : i < 3 ? 'bg-red-500/20 text-red-300' : 'bg-white/5 text-white/60'}`}>
                      {RankIcon ? <RankIcon className="w-5 h-5" /> : it.rank}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium truncate">{it.name}</h3>
                        {tab !== 'groups' && it.level && <span className="text-[10px] tracking-[0.2em] uppercase bg-white/10 text-white/70 px-2 py-0.5 rounded-full">Lv {it.level}</span>}
                      </div>
                      <div className="text-xs text-white/40 mt-0.5">
                        {tab === 'groups' ? `${it.memberCount} members · Code: ${it.code}` : `${it.role}${it.school ? ` · ${it.school}` : ''}${it.classroom ? ` · ${it.classroom}` : ''}`}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-serif text-2xl gradient-text-crimson">{(it.xp ?? it.totalXp).toLocaleString()}</div>
                      <div className="text-[10px] tracking-[0.3em] text-white/40 uppercase">XP</div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          <div className="text-center mt-10">
            <Link href="/dashboard" className="text-sm text-red-400 hover:text-red-300">Open your dashboard →</Link>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
