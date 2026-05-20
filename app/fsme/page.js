'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Mic, Briefcase, Crown, Cpu, Sparkles, Lightbulb, Brain, Heart, Globe, MessageCircle, Check, ArrowRight, Star } from 'lucide-react';

const defaultModules = [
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
];

const defaultPlans = [
  { name: 'Foundation', price: '1,000', tag: 'Per student / month', features: ['Core FSME curriculum', 'Weekly live workshops', 'Learning resources', 'Community access'] },
  { name: 'Accelerator', price: '2,500', tag: 'Per student / month', features: ['Everything in Foundation', '1:1 mentor sessions', 'Real-world projects', 'Certifications', 'Priority support'] },
  { name: 'Institutional', price: 'Custom', tag: 'Per school / annually', features: ['Whole-school deployment', 'Dedicated mentors', 'Teacher training', 'Custom curriculum', 'Branded portal'] },
];

const moduleIcons = [Mic, Briefcase, Crown, Cpu, Sparkles, Lightbulb, Brain, Heart, Globe, MessageCircle];

export default function FSME() {
  const [content, setContent] = useState({ modules: defaultModules, plans: defaultPlans });

  useEffect(() => {
    fetch('/api/site-content/fsme').then(r => r.json()).then(d => {
      if (d.content) {
        setContent({
          modules: d.content.modules?.length ? d.content.modules : defaultModules,
          plans: d.content.plans?.length ? d.content.plans : defaultPlans,
        });
      }
    }).catch(() => {});
  }, []);

  return (
    <div className="bg-black text-white min-h-screen">
      <Navbar />
      <section className="relative pt-40 pb-24 px-6 bg-cinematic noise">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative max-w-6xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 mb-8 rounded-full glass border border-red-500/20">
              <Sparkles className="w-3 h-3 text-red-400" />
              <span className="text-xs tracking-[0.3em] text-red-300">FLAGSHIP PROGRAM</span>
            </div>
            <h1 className="font-serif text-7xl md:text-9xl gradient-text-crimson text-glow leading-none">FSME</h1>
            <p className="font-serif text-2xl md:text-3xl text-white/85 mt-4">Future Skills and Modern Education</p>
            <p className="text-white/60 mt-8 max-w-2xl mx-auto text-lg">Ten future skills. One curriculum. Engineered for the institution of tomorrow.</p>
          </motion.div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-xs tracking-[0.4em] text-red-400 mb-6">— THE TEN PILLARS</div>
          <h2 className="font-serif text-5xl md:text-6xl gradient-text-metal mb-16">Skills that define the next century.</h2>
          <div className="grid md:grid-cols-2 gap-5">
            {content.modules.map((m, i) => {
              const Icon = moduleIcons[i % moduleIcons.length] || Mic;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.04 }}
                  className="group p-8 rounded-2xl glass border border-white/5 hover:border-red-500/30 transition flex gap-5 items-start"
                >
                  <div className="w-14 h-14 rounded-xl gradient-crimson flex items-center justify-center shrink-0 glow-crimson-sm">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-serif text-2xl mb-2">{m.title}</h3>
                    <p className="text-white/60 text-sm leading-relaxed">{m.description || m.desc || ''}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <div className="text-xs tracking-[0.4em] text-red-400 mb-6">— PRICING—</div>
            <h2 className="font-serif text-5xl md:text-6xl gradient-text-metal">Institutional value. Accessible price.</h2>
            <p className="text-white/60 mt-4">Starting at ₹1000 per month.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {content.plans.map((p, i) => {
              const featured = i === 1; // middle plan featured
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: i * 0.1 }}
                  className={`relative p-10 rounded-2xl border transition ${
                    featured
                      ? 'glass-strong border-red-500/40 glow-crimson-sm scale-105'
                      : 'glass border-white/10 hover:border-red-500/30'
                  }`}
                >
                  {featured && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full gradient-crimson text-[10px] tracking-[0.3em] text-white">
                      MOST CHOSEN
                    </div>
                  )}
                  <h3 className="font-serif text-3xl mb-2">{p.name}</h3>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-white/60">{p.price === 'Custom' ? '' : '₹'}</span>
                    <span className="font-serif text-5xl gradient-text-crimson">{p.price}</span>
                  </div>
                  <p className="text-white/50 text-sm mb-8">{p.tag}</p>
                  <ul className="space-y-3 mb-8">
                    {(p.features || []).map((f, j) => (
                      <li key={j} className="flex gap-2 text-white/75 text-sm">
                        <Check className="w-4 h-4 text-red-400 shrink-0 mt-0.5" /> {f}
                      </li>
                    ))}
                  </ul>
                  <Link href="/partnership" className="btn-premium block text-center px-6 py-3 rounded-full gradient-crimson text-white">
                    Get Started
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />

    </div>
  );
}
