'use client';

import { useState } from 'react';
import { useStockStore } from '@/stores/stockStore';
import { clsx } from '@/lib/format';

const STATUS_META = {
  connected: { label: 'Live', dot: 'bg-positive', text: 'text-positive' },
  connecting: { label: 'Connecting', dot: 'bg-warning animate-pulse', text: 'text-warning' },
  reconnecting: { label: 'Reconnecting', dot: 'bg-warning animate-pulse', text: 'text-warning' },
  disconnected: { label: 'Offline', dot: 'bg-negative', text: 'text-negative' },
};

export function Header({ search, onSearchChange }: { search: string; onSearchChange: (v: string) => void }) {
  const connectionStatus = useStockStore((s) => s.connectionStatus);
  const watchlist = useStockStore((s) => s.watchlist);
  const watchlistOnly = useStockStore((s) => s.watchlistOnly);
  const setWatchlistOnly = useStockStore((s) => s.setWatchlistOnly);
  const meta = STATUS_META[connectionStatus];
  const [focused, setFocused] = useState(false);

  return (
    <header className="flex items-center gap-4 px-4 h-14 border-b border-border bg-bg-surface">
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded bg-accent flex items-center justify-center font-display font-bold text-xs text-white">EP</div>
        <span className="font-display font-semibold text-sm text-ink hidden sm:inline">EquityPulse</span>
      </div>

      <div className={clsx('flex-1 max-w-md relative', focused && 'ring-1 ring-accent-bright rounded-md')}>
        <input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Search symbol or company… ( / )"
          aria-label="Search stocks"
          className="w-full bg-bg-inset border border-border rounded-md px-3 py-1.5 text-sm text-ink placeholder:text-ink-faint outline-none"
        />
      </div>

      <button
        onClick={() => setWatchlistOnly(!watchlistOnly)}
        className={clsx(
          'flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border transition-colors',
          watchlistOnly ? 'border-accent-bright text-accent-bright bg-accent/15' : 'border-border text-ink-muted hover:text-ink',
        )}
      >
        ★ Watchlist <span className="font-mono">{watchlist.size}</span>
      </button>

      <div className="flex items-center gap-1.5 text-xs">
        <span className={clsx('w-1.5 h-1.5 rounded-full', meta.dot)} />
        <span className={meta.text}>{meta.label}</span>
      </div>
    </header>
  );
}
