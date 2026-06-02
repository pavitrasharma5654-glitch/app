import './globals.css';
import { Toaster } from '@/components/ui/sonner';
import AIAssistant from '@/components/AIAssistant';
import LayoutClient from '@/components/LayoutClient';

export const metadata = {
  title: 'MØMÉ — Mother Of Modern Education',
  description: 'Building Future-Ready Students For Tomorrow. A world-class futuristic educational ecosystem by MØMÉ and FSME.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body>
        <LayoutClient>{children}</LayoutClient>
        <AIAssistant />
        <Toaster theme="dark" position="top-right" />
      </body>
    </html>
  );
}
