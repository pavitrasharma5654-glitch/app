'use client';
import { useEffect, useState } from 'react';

// Fetches dynamic content for a page key from /api/site-content/page_{key}.
// Returns merged content (defaults + overrides). Page edits via the admin
// Content Manager update fields under the same key.
export default function useSiteContent(key, defaults = {}) {
  const [content, setContent] = useState(defaults);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/site-content/page_${key}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (d && d.content && typeof d.content === 'object') {
          setContent({ ...defaults, ...d.content });
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { content, loaded };
}
