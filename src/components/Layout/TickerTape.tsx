'use client';

import { useMemo } from 'react';
import { useStockStore } from '@/stores/stockStore';
import { formatINR, formatPercent, clsx } from '@/lib/format';
import type { Stock } from '@/types/stock';

export function TickerTape({ stocks }: { stocks: Stock[] }) {
  const livePrices = useStockStore((s) => s.livePrices);

  const tapeStocks = useMemo(() => {
    // A fixed sample so the tape composition doesn't jump around as filters change.
    return stocks.slice(0, 24);
  }, [stocks]);

  if (tapeStocks.length === 0) return <div className="h-9 border-b border-border bg-bg-surface" />;

  const items = tapeStocks.map((s) => {
    const live = livePrices[s.symbol];
    return { symbol: s.symbol, price: live?.lastPrice ?? s.lastPrice, change: live?.changePercent ?? s.changePercent };
  });

  const renderItems = (keyPrefix: string) =>
    items.map((item, i) => (
      <span key={`${keyPrefix}-${item.symbol}-${i}`} className="inline-flex items-center gap-1.5 px-4 font-mono text-xs whitespace-nowrap">
        <span className="text-ink-muted font-semibold">{item.symbol}</span>
        <span className="text-ink tabular">{formatINR(item.price)}</span>
        <span className={clsx('tabular', item.change >= 0 ? 'text-positive' : 'text-negative')}>{formatPercent(item.change)}</span>
      </span>
    ));

  return (
    <div className="h-9 border-b border-border bg-bg-surface overflow-hidden relative">
      <div className="flex animate-ticker w-max">
        {renderItems('a')}
        {renderItems('b')}
      </div>
    </div>
  );
}
