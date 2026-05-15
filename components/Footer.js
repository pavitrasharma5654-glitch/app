import Link from 'next/link';
import { Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="relative mt-32 border-t border-white/5 bg-black">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-500/60 to-transparent" />
      <div className="max-w-7xl mx-auto px-6 py-16 grid md:grid-cols-4 gap-12">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full gradient-crimson flex items-center justify-center font-serif text-white text-xl font-bold">M</div>
            <div>
              <div className="font-serif text-2xl tracking-[0.2em] gradient-text-metal">MØMÉ</div>
              <div className="text-[10px] tracking-[0.3em] text-red-400/80">MOTHER OF MODERN EDUCATION</div>
            </div>
          </div>
          <p className="text-white/60 max-w-md leading-relaxed">
            Transforming education into a future-focused ecosystem. Building visionary, future-ready students through MØMÉ and the flagship FSME program.
          </p>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-4 tracking-wide">Explore</h4>
          <ul className="space-y-2 text-white/60">
            <li><Link href="/about" className="hover:text-red-400 transition">About MØMÉ</Link></li>
            <li><Link href="/fsme" className="hover:text-red-400 transition">FSME Program</Link></li>
            <li><Link href="/founder" className="hover:text-red-400 transition">Founder</Link></li>
            <li><Link href="/partnership" className="hover:text-red-400 transition">School Partnerships</Link></li>
            <li><Link href="/careers" className="hover:text-red-400 transition">Careers</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-4 tracking-wide">Contact</h4>
          <ul className="space-y-3 text-white/60 text-sm">
            <li className="flex items-start gap-2"><Phone className="w-4 h-4 mt-0.5 text-red-400" /> +91 9817034041</li>
            <li className="flex items-start gap-2"><Mail className="w-4 h-4 mt-0.5 text-red-400" /> themomentis.mome@gmail.com</li>
            <li className="flex items-start gap-2"><MapPin className="w-4 h-4 mt-0.5 text-red-400" /> India</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-white/40">
          <div>© {new Date().getFullYear()} MØMÉ. All rights reserved.</div>
          <div className="tracking-[0.3em]">BUILDING FUTURE-READY STUDENTS FOR TOMORROW</div>
        </div>
      </div>
    </footer>
  );
}
