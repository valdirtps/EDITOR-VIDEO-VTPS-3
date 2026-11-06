import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Remix Video Editor VTPS',
  description: 'A professional-grade web-based video editor with multi-track timeline, effects, transitions, and FFmpeg rendering.',
  openGraph: {
    title: 'Remix Video Editor VTPS',
    description: 'A professional-grade web-based video editor with multi-track timeline, effects, transitions, and FFmpeg rendering.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <body className="antialiased bg-zinc-950 text-zinc-100 font-sans selection:bg-blue-600/30 selection:text-blue-200" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}

