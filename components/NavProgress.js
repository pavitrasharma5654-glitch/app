'use client';
import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

// Thin crimson progress bar at the top of the viewport that briefly fills
// every time the route changes. Gives the platform instant tactile feedback
// during navigation, masking any latency between click and paint.
export default function NavProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Trigger a quick progress animation on every route change.
    setVisible(true);
    setProgress(15);
    const t1 = setTimeout(() => setProgress(55), 80);
    const t2 = setTimeout(() => setProgress(85), 220);
    const t3 = setTimeout(() => setProgress(100), 380);
    const t4 = setTimeout(() => { setVisible(false); setProgress(0); }, 600);
    return () => {
      [t1, t2, t3, t4].forEach(clearTimeout);
    };
  }, [pathname, searchParams]);

  // Also catch user-initiated clicks on Links so the bar starts the
  // instant they click, not when the new route's first paint happens.
  useEffect(() => {
    const onClick = (e) => {
      const a = e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      // Only internal links and not the current pathname
      try {
        const url = new URL(href, window.location.origin);
        if (url.origin !== window.location.origin) return;
        if (url.pathname === window.location.pathname) return;
      } catch { return; }
      setVisible(true);
      setProgress(20);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return (
    <div
      aria-hidden
      className="fixed top-0 left-0 right-0 z-[9999] pointer-events-none"
      style={{
        height: 2,
        opacity: visible ? 1 : 0,
        transition: 'opacity 300ms ease-out',
      }}
    >
      <div
        style={{
          height: '100%',
          width: `${progress}%`,
          background: 'linear-gradient(90deg, #7f1d1d, #dc143c, #ff6b8a)',
          boxShadow: '0 0 14px rgba(220,20,60,0.7), 0 0 28px rgba(220,20,60,0.4)',
          transition: 'width 240ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </div>
  );
}
