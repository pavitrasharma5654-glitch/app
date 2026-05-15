import './globals.css';
import { Toaster } from '@/components/ui/sonner';

export const metadata = {
  title: 'MØMÉ — Mother Of Modern Education',
  description: 'Building Future-Ready Students For Tomorrow. A world-class futuristic educational ecosystem by MØMÉ & FSME.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body>
        {children}
        <Toaster theme="dark" position="top-right" />
      </body>
    </html>
  );
}
