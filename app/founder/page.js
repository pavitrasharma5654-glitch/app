'use client';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import useSiteContent from '@/lib/useSiteContent';
import { Drama, BookOpen, Rocket, Eye } from 'lucide-react';

const roles = [
  { icon: Drama, title: 'Actor', desc: 'Storyteller of the human condition. A craft refined under spotlight.' },
  { icon: BookOpen, title: 'Author', desc: 'Words as weapons of clarity. Pages as portals to vision.' },
  { icon: Rocket, title: 'Entrepreneur', desc: 'Founder of MØMÉ. Builder of a new institutional standard.' },
  { icon: Eye, title: 'Visionary', desc: 'The mind behind FSME. Architect of education&apos;s next chapter.' },
];

export default function Founder() {
  const { content } = useSiteContent('founder', {
    eyebrow: '— THE FOUNDER',
    name: 'Pavitra Sharma',
    tagline: 'Actor. Author. Entrepreneur. Visionary.',
    bio1: 'Pavitra Sharma is the architect of MØMÉ and its flagship FSME program. A polymath whose lens moves seamlessly across stage, page, boardroom and classroom, he carries one obsession: building students the world has not yet seen.',
    bio2: 'His vision did not begin with a curriculum. It began with a question. What if education evolved as fast as the world it prepares us for?',
    quote: 'We owe the next generation more than information. We owe them imagination, identity and the institutional courage to use both.',
  });
  return (
    <div className="bg-black text-white min-h-screen">
      <Navbar />
      <section className="relative pt-40 pb-20 px-6 bg-cinematic noise">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative max-w-6xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1 }} className="relative">
            <div className="absolute -inset-6 rounded-3xl bg-gradient-to-br from-red-600/30 via-red-900/20 to-transparent blur-2xl" />
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden border border-red-500/30 gradient-border glow-crimson-sm">
              <Image src={`/api/founder-photo?t=${Date.now()}`} alt="Pavitra Sharma" fill className="object-cover" priority unoptimized />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6">
                <div className="text-xs tracking-[0.3em] text-red-300 mb-2">FOUNDER</div>
                <div className="font-serif text-3xl text-white">{content.name}</div>
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3 }}>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-6">{content.eyebrow}</div>
            <h1 className="font-serif text-6xl md:text-7xl gradient-text-crimson text-glow leading-[0.95]">{content.name}</h1>
            <p className="font-serif text-xl text-white/70 mt-4 italic">{content.tagline}</p>
            <div className="mt-8 space-y-4 text-white/70 leading-relaxed text-lg">
              <p>{content.bio1}</p>
              <p>{content.bio2}</p>
              <p>MØMÉ is the answer. FSME is the blueprint.</p>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-xs tracking-[0.4em] text-red-400 mb-6">— FOUR LIVES. ONE MIND.</div>
          <h2 className="font-serif text-5xl md:text-6xl gradient-text-metal mb-16">The man behind the movement.</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {roles.map((r, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.08 }}
                className="p-8 rounded-2xl glass border border-white/5 hover:border-red-500/30 transition hover:-translate-y-1"
              >
                <r.icon className="w-7 h-7 text-red-400 mb-5" />
                <h3 className="font-serif text-2xl mb-3">{r.title}</h3>
                <p className="text-white/55 text-sm leading-relaxed">{r.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="text-6xl font-serif gradient-text-crimson mb-6">“</div>
          <p className="font-serif text-3xl md:text-4xl text-white/90 leading-snug italic">
            {content.quote}
          </p>
          <div className="mt-8 text-red-300 tracking-[0.3em] text-xs">— {content.name?.toUpperCase()}</div>
        </div>
      </section>

      <Footer />

    </div>
  );
}
