'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';

// Cinematic but FAST page transition.
// Enter is the longer "performative" beat (subtle rise + fade in 0.35s).
// Exit is intentionally snappy (0.12s opacity fade) so the new page can
// start animating in almost immediately instead of waiting for the old
// page to gracefully leave first. This minimises perceived navigation latency.
export default function PageTransition({ children }) {
  const pathname = usePathname();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{
          opacity: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
          y: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
