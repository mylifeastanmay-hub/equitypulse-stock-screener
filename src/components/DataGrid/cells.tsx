'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { formatCrore, formatINR, formatPercent, formatVolume, clsx } from '@/lib/format';

function useFlash(value: number) {
  const prevRef = useRef(value);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);

  useEffect(() => {
    if (value > prevRef.current) setFlash('up');
    else if (value < prevRef.current) setFlash('down');
    prevRef.current = value;

    if (flash) {
      const t = setTimeout(() => setFlash(null), 600);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return flash;
}

export const PriceCell = memo(function PriceCell({ value }: { value: number }) {
  const flash = useFlash(value);
  return (
    <span className={clsx('block px-2 py-0.5 rounded tabular font-mono text-sm', flash === 'up' && 'animate-flash-up', flash === 'down' && 'animate-flash-down')}>
      {formatINR(value)}
    </span>
  );
});

export const ChangeCell = memo(function ChangeCell({ value }: { value: number }) {
  const positive = value > 0;
  const negative = value < 0;
  return (
    <span
      className={clsx(
        'tabular font-mono text-sm flex items-center gap-1',
        positive && 'text-positive',
        negative && 'text-negative',
        !positive && !negative && 'text-ink-muted',
      )}
    >
      {positive && '▲'}
      {negative && '▼'}
      {formatPercent(value)}
    </span>
  );
});

export const VolumeCell = memo(function VolumeCell({ value }: { value: number }) {
  return <span className="tabular font-mono text-sm text-ink-muted">{formatVolume(value)}</span>;
});

export const MarketCapCell = memo(function MarketCapCell({ value }: { value: number }) {
  return <span className="tabular font-mono text-sm text-ink-muted">{formatCrore(value)}</span>;
});

export const RSICell = memo(function RSICell({ value }: { value: number }) {
  const zone = value < 30 ? 'oversold' : value > 70 ? 'overbought' : 'neutral';
  return (
    <span
      className={clsx(
        'tabular font-mono text-xs px-1.5 py-0.5 rounded',
        zone === 'oversold' && 'bg-positive-light text-positive',
        zone === 'overbought' && 'bg-negative-light text-negative',
        zone === 'neutral' && 'bg-bg-raised text-ink-muted',
      )}
    >
      {value.toFixed(1)}
    </span>
  );
});

export const SymbolCell = memo(function SymbolCell({
  symbol,
  inWatchlist,
  onToggleWatchlist,
}: {
  symbol: string;
  inWatchlist: boolean;
  onToggleWatchlist: () => void;
}) {
  return (
    <div className="flex items-center gap-1.5 px-1">
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleWatchlist();
        }}
        aria-label={inWatchlist ? `Remove ${symbol} from watchlist` : `Add ${symbol} to watchlist`}
        className={clsx('text-xs leading-none transition-colors', inWatchlist ? 'text-accent-bright' : 'text-ink-faint hover:text-ink-muted')}
      >
        {inWatchlist ? '★' : '☆'}
      </button>
      <span className="font-mono font-semibold text-sm text-ink">{symbol}</span>
    </div>
  );
});
