'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';

// Cinematic page transition — slide + subtle scale, no blur.
// Each route enters by sliding up + scaling from 98% with a snappy crimson
// glow framing animation; exits with an inverse glide. Uses spring physics
// for a "premium" tactile feel like high-end native apps.
export default function PageTransition({ children }) {
  const pathname = usePathname();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 22, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.99 }}
        transition={{
          opacity: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
          y: { type: 'spring', stiffness: 260, damping: 28, mass: 0.7 },
          scale: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
        }}
        style={{ transformOrigin: 'center top' }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
