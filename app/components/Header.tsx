'use client';

import { useEffect, useState } from 'react';

/**
 * Dashboard header with Sentinel branding and a live-updating clock.
 * @returns {JSX.Element} Header bar with logo on the left and clock on the right.
 */
export default function Header() {
  const [time, setTime] = useState<string>('');

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="flex items-center justify-between px-6 py-4 bg-zinc-900 border-b border-zinc-800">
      <div className="flex items-center gap-2">
        <span className="text-red-500 text-lg">◈</span>
        <span className="text-xl font-bold tracking-tight text-zinc-50">
          Sentinel
        </span>
      </div>
      <time
        suppressHydrationWarning
        className="text-sm font-mono text-zinc-400"
      >
        {time}
      </time>
    </header>
  );
}
