'use client';
import { Suspense } from 'react';
import PageTransition from './PageTransition';
import NavProgress from './NavProgress';

// Client wrapper for the root layout. Adds:
//  • a thin crimson progress bar at the top during route changes
//  • a smooth fade + rise + blur transition between pages
export default function LayoutClient({ children }) {
  return (
    <>
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>
      <PageTransition>{children}</PageTransition>
    </>
  );
}
