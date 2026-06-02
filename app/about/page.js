'use client';
import { motion } from 'framer-motion';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import useSiteContent from '@/lib/useSiteContent';
import { Lightbulb, Rocket, MessageSquare, Crown, Cpu, Wand2, Heart, Smile, Compass } from 'lucide-react';

const values = [
  { icon: Wand2, title: 'Creativity', desc: 'The currency of the future. We make it native to every learner.' },
  { icon: Rocket, title: 'Entrepreneurship', desc: 'From idea to enterprise, taught as a way of life.' },
  { icon: MessageSquare, title: 'Communication', desc: 'Articulate. Persuasive. Magnetic. Communication redefined.' },
  { icon: Crown, title: 'Leadership', desc: 'Quiet conviction. Loud impact. Leadership for the world ahead.' },
  { icon: Cpu, title: 'AI Awareness', desc: 'Fluency in the language of machines and the ethics of intelligence.' },
  { icon: Lightbulb, title: 'Innovation', desc: 'The mindset that turns the impossible into inevitable.' },
  { icon: Heart, title: 'Confidence', desc: 'Inner power, refined into presence.' },
  { icon: Smile, title: 'Personality', desc: 'Identity sculpted with intention and elegance.' },
  { icon: Compass, title: 'Future Readiness', desc: 'A compass for an unpredictable world.' },
];

export default function About() {
  const { content } = useSiteContent('about', {
    eyebrow: '— ABOUT',
    headline: 'MØMÉ',
    subheadline: 'Mother Of Modern Education',
    body1: 'MØMÉ is not a school. MØMÉ is a movement. Born from the belief that the world\u2019s classrooms are still preparing students for a century that has already ended, MØMÉ reimagines education as a living, breathing, future-focused ecosystem.',
    body2: 'We are the mother of a new kind of education.',
  });
  return (
    <div className="bg-black text-white min-h-screen">
      <Navbar />
      <section className="relative pt-40 pb-20 px-6 bg-cinematic noise">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative max-w-6xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-6">{content.eyebrow}</div>
            <h1 className="font-serif text-6xl md:text-8xl gradient-text-crimson text-glow leading-[0.95]">{content.headline}</h1>
            <p className="font-serif text-2xl md:text-3xl text-white/80 mt-4">{content.subheadline}</p>
            <p className="text-white/60 mt-8 max-w-3xl text-lg leading-relaxed">
              {content.body1}
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-24 px-6">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
            <div className="text-xs tracking-[0.4em] text-red-400 mb-6">— THE VISION</div>
            <h2 className="font-serif text-5xl md:text-6xl gradient-text-metal leading-tight">
              Transform education into a <span className="italic text-red-400">future-focused</span> ecosystem.
            </h2>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="text-white/70 text-lg leading-relaxed space-y-4">
            <p>For generations, education has prepared students for jobs that no longer exist, with skills that no longer suffice, inside systems that no longer scale.</p>
            <p>MØMÉ is the answer. A reimagined institution where creativity, entrepreneurship, communication, leadership, AI fluency and personality are not extracurricular, they are the curriculum.</p>
            <p className="text-red-300 italic font-serif text-xl">We are the mother of a new kind of education.</p>
          </motion.div>
        </div>
      </section>

      <section className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="text-center mb-20">
            <div className="text-xs tracking-[0.4em] text-red-400 mb-6">— OUR PILLARS</div>
            <h2 className="font-serif text-5xl md:text-6xl gradient-text-metal">Nine principles. One philosophy.</h2>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-5">
            {values.map((v, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.05 }}
                className="group p-8 rounded-2xl glass border border-white/5 hover:border-red-500/30 hover:-translate-y-1 transition"
              >
                <v.icon className="w-7 h-7 text-red-400 mb-5" />
                <h3 className="font-serif text-2xl mb-2">{v.title}</h3>
                <p className="text-white/55 text-sm leading-relaxed">{v.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Footer />

    </div>
  );
}
