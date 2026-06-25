'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, User, LogOut, LayoutDashboard, ChevronDown } from 'lucide-react';

const links = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About MØMÉ' },
  { href: '/fsme', label: 'FSME' },
  { href: '/founder', label: 'Founder' },
  { href: '/showcase', label: 'Showcase' },
  { href: '/leaderboard', label: 'Leaderboard' },
  { href: '/marketplace', label: 'Marketplace' },
  { href: '/submit', label: 'Submit' },
  { href: '/partnership', label: 'Partner' },
  { href: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    try {
      const u = localStorage.getItem('mome_user');
      if (u) setUser(JSON.parse(u));
    } catch {}
  }, [pathname]);

  const logout = () => {
    localStorage.removeItem('mome_token');
    localStorage.removeItem('mome_user');
    setUser(null);
    setMenuOpen(false);
    router.push('/');
  };

  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? 'glass-strong py-3 border-b border-white/5' : 'bg-transparent py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
        <Link href="/" className="group flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-red-600/40 blur-lg group-hover:bg-red-600/60 transition" />
            <div className="relative w-10 h-10 rounded-full gradient-crimson flex items-center justify-center font-serif text-white text-xl font-bold">M</div>
          </div>
          <div className="leading-none">
            <div className="font-serif text-2xl tracking-[0.2em] gradient-text-metal font-semibold">MØMÉ</div>
            <div className="text-[10px] tracking-[0.3em] text-red-400/80 mt-0.5">MOTHER OF MODERN EDUCATION</div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`relative px-4 py-2 text-sm tracking-wide transition-colors ${active ? 'text-white' : 'text-white/60 hover:text-white'}`}
              >
                {l.label}
                {active && <motion.span layoutId="nav-underline" className="absolute left-3 right-3 -bottom-1 h-[2px] gradient-crimson rounded-full" />}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <div className="relative">
              <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2 px-4 py-2 rounded-full glass border border-white/10 hover:border-red-500/40 transition">
                <div className="w-7 h-7 rounded-full gradient-crimson flex items-center justify-center text-white text-xs font-bold">{user.name?.[0]?.toUpperCase() || 'U'}</div>
                <span className="text-sm text-white">{user.name?.split(' ')[0]}</span>
                <ChevronDown className="w-3 h-3 text-white/60" />
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="absolute right-0 top-full mt-2 w-56 glass-strong rounded-xl border border-white/10 overflow-hidden"
                  >
                    <div className="p-3 border-b border-white/5">
                      <div className="text-xs text-white/50">{user.email}</div>
                      <div className="text-[10px] tracking-[0.3em] text-red-400 mt-1 uppercase">{user.role?.replace('_', ' ')}</div>
                    </div>
                    {user.role === 'super_admin' && (
                      <Link href="/admin" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm text-white hover:bg-white/5 transition">
                        <LayoutDashboard className="w-4 h-4 text-red-400" /> Admin Dashboard
                      </Link>
                    )}
                    {['admin', 'expert'].includes(user.role) && (
                      <Link href="/admin" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm text-white hover:bg-white/5 transition">
                        <LayoutDashboard className="w-4 h-4 text-red-400" /> Staff Dashboard
                      </Link>
                    )}
                    {user.role === 'teacher' && (
                      <Link href="/teacher" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm text-white hover:bg-white/5 transition">
                        <LayoutDashboard className="w-4 h-4 text-red-400" /> Teacher Studio
                      </Link>
                    )}
                    {user.role === 'student' && (
                      <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm text-white hover:bg-white/5 transition">
                        <LayoutDashboard className="w-4 h-4 text-red-400" /> Student Studio
                      </Link>
                    )}
                    <button onClick={logout} className="w-full flex items-center gap-2 px-4 py-3 text-sm text-white hover:bg-red-500/10 transition">
                      <LogOut className="w-4 h-4 text-red-400" /> Logout
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <>
          <Link href="/login" className="btn-premium px-4 py-2 rounded-full text-xs font-medium bg-white/5 border border-white/10 hover:border-red-500/40 hover:bg-red-500/10 transition whitespace-nowrap flex items-center gap-1.5">
            <User className="w-3.5 h-3.5" /> Login
          </Link>
          <Link href="/signup" className="btn-premium px-4 py-2 rounded-full text-xs font-medium gradient-crimson glow-crimson-sm hover:scale-105 transition whitespace-nowrap">
            Get Started
          </Link>
            </>
          )}
        </div>

        <button onClick={() => setOpen(!open)} className="lg:hidden text-white">
          {open ? <X /> : <Menu />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="lg:hidden glass-strong overflow-hidden">
            <div className="px-6 py-4 flex flex-col gap-1">
              {links.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="py-2 text-white/80 hover:text-red-400">{l.label}</Link>
              ))}
              <div className="border-t border-white/5 my-2" />
              {user ? (
                <>
                  {['super_admin', 'admin', 'expert'].includes(user.role) && <Link href="/admin" onClick={() => setOpen(false)} className="py-2 text-red-400">Admin Dashboard</Link>}
                  {user.role === 'teacher' && <Link href="/teacher" onClick={() => setOpen(false)} className="py-2 text-red-400">Teacher Studio</Link>}
                  {user.role === 'student' && <Link href="/dashboard" onClick={() => setOpen(false)} className="py-2 text-red-400">Student Studio</Link>}
                  <button onClick={logout} className="py-2 text-red-400 text-left">Logout</button>
                </>
              ) : (
                <>
                  <Link href="/login" onClick={() => setOpen(false)} className="py-2 text-white">Login</Link>
                  <Link href="/signup" onClick={() => setOpen(false)} className="py-2 text-red-400">Get Started</Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
