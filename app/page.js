'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, GraduationCap, Building2, Users, Brain, Star, Play, Trophy } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import useSiteContent from '@/lib/useSiteContent';

const pillars = [
  { icon: Brain, title: 'AI Awareness', desc: 'Tomorrow\'s literacy. Today.' },
  { icon: Sparkles, title: 'Creative Intelligence', desc: 'The new genius.' },
  { icon: Users, title: 'Leadership', desc: 'Conviction with purpose.' },
  { icon: GraduationCap, title: 'Public Speaking', desc: 'Command any room.' },
  { icon: Building2, title: 'Entrepreneurship', desc: 'Build the future.' },
  { icon: Star, title: 'Personality', desc: 'Confidence as identity.' },
];

const stats = [
  { n: '10+', l: 'Future Skills' },
  { n: '₹1000', l: 'Starting / month' },
  { n: '∞', l: 'Possibilities' },
  { n: '1', l: 'Vision' },
];

export default function Home() {
  const [showcase, setShowcase] = useState([]);
  const [playingId, setPlayingId] = useState(null);
  const { content } = useSiteContent('home', {
    eyebrow: 'MOTHER OF MODERN EDUCATION',
    headline: 'MØMÉ',
    subheadline: 'Building Future-Ready Students For Tomorrow.',
    intro: 'A futuristic educational ecosystem fusing creativity, entrepreneurship, leadership and AI awareness. Powered by the flagship FSME program.',
    ctaPrimary: 'Discover FSME',
    ctaSecondary: 'Partner With MØMÉ',
  });
  useEffect(() => {
    fetch('/api/videos/showcase').then(r => r.json()).then(d => setShowcase(d.items || [])).catch(() => {});
  }, []);

  return (
    <div className="relative bg-black text-white min-h-screen overflow-hidden">
      <Navbar />

      {/* HERO */}
      <section className="relative min-h-screen flex items-center justify-center bg-cinematic noise">
        <div className="absolute inset-0 bg-grid opacity-40" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-crimson-glow opacity-60 pointer-events-none" />

        <div className="relative z-10 max-w-6xl mx-auto px-6 text-center pt-32 pb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="inline-flex items-center gap-2 px-4 py-2 mb-8 rounded-full glass border border-red-500/20"
          >
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-xs tracking-[0.3em] text-red-300">{content.eyebrow}</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
            className="font-serif text-[20vw] md:text-[14rem] leading-[0.85] tracking-tighter font-bold gradient-text-crimson text-glow"
          >
            {content.headline}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.6 }}
            className="mt-8 font-serif text-2xl md:text-4xl text-white/95 max-w-3xl mx-auto leading-tight"
          >
            {content.subheadline}
          </motion.p>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1 }}
            className="mt-6 text-white/60 max-w-2xl mx-auto text-base md:text-lg leading-relaxed"
          >
            {content.intro}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 1.2 }}
            className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link href="/fsme" className="btn-premium group px-8 py-4 rounded-full gradient-crimson glow-crimson text-white font-medium flex items-center gap-2 hover:scale-105 transition">
              {content.ctaPrimary} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
            </Link>
            <Link href="/partnership" className="btn-premium px-8 py-4 rounded-full glass border border-white/10 hover:border-red-500/40 text-white font-medium">
              {content.ctaSecondary}
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.5 }}
            className="mt-24 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto"
          >
            {stats.map((s, i) => (
              <div key={i} className="text-center">
                <div className="font-serif text-4xl md:text-5xl gradient-text-metal mb-2">{s.n}</div>
                <div className="text-xs tracking-[0.2em] text-white/50">{s.l}</div>
              </div>
            ))}
          </motion.div>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white/30 text-xs tracking-[0.4em] float">SCROLL</div>
      </section>

      {/* VISION SECTION */}
      <section className="relative py-32 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-6">— THE VISION</div>
            <h2 className="font-serif text-5xl md:text-7xl leading-tight gradient-text-metal max-w-4xl">
              Education redefined as a <span className="italic text-red-400">future-focused</span> ecosystem.
            </h2>
            <p className="mt-8 text-white/60 text-lg max-w-2xl leading-relaxed">
              We are not a school. We are not a course. MØMÉ is the institutional movement reshaping how generations learn, think, lead, and create.
            </p>
          </motion.div>

          <div className="mt-20 grid md:grid-cols-3 gap-5">
            {pillars.map((p, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.08 }}
                className="group relative p-8 rounded-2xl glass border border-white/5 hover:border-red-500/30 transition-all hover:-translate-y-2 hover:glow-crimson-sm cursor-default"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/10 rounded-full blur-2xl group-hover:bg-red-500/30 transition" />
                <p.icon className="w-8 h-8 text-red-400 mb-6" />
                <h3 className="font-serif text-2xl text-white mb-2">{p.title}</h3>
                <p className="text-white/50 text-sm">{p.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FSME CTA */}
      <section className="relative py-32 px-6">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-red-950/10 to-transparent" />
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
          className="relative max-w-6xl mx-auto glass-strong rounded-3xl p-12 md:p-20 border border-red-500/20 gradient-border overflow-hidden"
        >
          <div className="absolute -top-32 -right-32 w-96 h-96 bg-red-600/30 rounded-full blur-3xl" />
          <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-red-900/30 rounded-full blur-3xl" />
          <div className="relative grid md:grid-cols-2 gap-10 items-center">
            <div>
              <div className="text-xs tracking-[0.4em] text-red-400 mb-6">— FLAGSHIP PROGRAM</div>
              <h2 className="font-serif text-5xl md:text-6xl gradient-text-metal leading-tight">FSME</h2>
              <p className="font-serif text-xl text-white/80 mt-2">Future Skills &amp; Modern Education</p>
              <p className="text-white/60 mt-6 leading-relaxed">
                Ten future skills. One curriculum. Designed for the institution of tomorrow. From public speaking to AI literacy, FSME is the foundation modern students deserve.
              </p>
              <div className="mt-8 flex items-center gap-4">
                <div className="font-serif text-4xl gradient-text-crimson">₹1000</div>
                <div className="text-white/50 text-sm">starting / month</div>
              </div>
              <Link href="/fsme" className="btn-premium mt-8 inline-flex items-center gap-2 px-7 py-3 rounded-full gradient-crimson text-white glow-crimson-sm">
                Explore FSME <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="relative">
              <div className="aspect-square rounded-2xl bg-gradient-to-br from-red-950/40 via-black to-red-900/20 border border-red-500/20 flex items-center justify-center">
                <div className="font-serif text-[10rem] gradient-text-crimson text-glow">F</div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* PUBLIC SHOWCASE PREVIEW */}
      {showcase.length > 0 && (
        <section className="relative py-24 px-6">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-red-950/10 to-transparent" />
          <div className="relative max-w-7xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-4 py-2 mb-6 rounded-full glass border border-red-500/20">
                <Trophy className="w-3 h-3 text-red-400" />
                <span className="text-xs tracking-[0.3em] text-red-300">SCHOLARSHIP WINNERS</span>
              </div>
              <h2 className="font-serif text-5xl md:text-6xl gradient-text-metal">Voices of the future.</h2>
              <p className="text-white/55 mt-4 max-w-2xl mx-auto">Featured submissions from our scholarship winners and standout students.</p>
            </motion.div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {showcase.slice(0, 3).map((v) => (
                <motion.div
                  key={v.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5 }}
                  className="glass-strong rounded-2xl border border-red-500/20 overflow-hidden hover:border-red-500/50 transition group"
                >
                  <div className="relative aspect-video bg-black overflow-hidden">
                    {playingId === v.id ? (
                      <video controls autoPlay className="w-full h-full" src={`/api/videos/${v.id}/stream`} />
                    ) : (
                      <button onClick={() => setPlayingId(v.id)} className="absolute inset-0 flex items-center justify-center gradient-crimson opacity-90 group-hover:opacity-100 transition">
                        <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition">
                          <Play className="w-8 h-8 text-white ml-1" fill="white" />
                        </div>
                      </button>
                    )}
                  </div>
                  <div className="p-6">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[10px] tracking-[0.25em] uppercase text-red-400">{v.category}</span>
                      <span className="text-[10px] tracking-[0.25em] uppercase gradient-crimson text-white px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                        <Star className="w-2.5 h-2.5" /> Featured
                      </span>
                    </div>
                    <h3 className="font-serif text-xl text-white">{v.title}</h3>
                    {v.description && <p className="text-white/55 text-sm mt-2 line-clamp-2">{v.description}</p>}
                    <div className="text-xs text-white/40 mt-3">By {v.studentName || v.uploaderName}</div>
                  </div>
                </motion.div>
              ))}
            </div>
            <div className="text-center mt-12">
              <Link href="/showcase" className="btn-premium inline-flex items-center gap-2 px-7 py-3 rounded-full glass border border-red-500/30 hover:bg-red-500/10 transition">
                Explore the full showcase <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
}
