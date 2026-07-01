'use client';

import { createColumnHelper } from '@tanstack/react-table';
import type { Stock } from '@/types/stock';
import { useStockStore } from '@/stores/stockStore';
import { ChangeCell, MarketCapCell, PriceCell, RSICell, SymbolCell, VolumeCell } from './cells';

const columnHelper = createColumnHelper<Stock>();

function WatchlistSymbolCell({ symbol }: { symbol: string }) {
  const watchlist = useStockStore((s) => s.watchlist);
  const toggleWatchlist = useStockStore((s) => s.toggleWatchlist);
  return <SymbolCell symbol={symbol} inWatchlist={!!watchlist[symbol]} onToggleWatchlist={() => toggleWatchlist(symbol)} />;
}

export const stockColumns = [
  columnHelper.accessor('symbol', {
    header: 'Symbol',
    size: 130,
    cell: (info) => <WatchlistSymbolCell symbol={info.getValue()} />,
    enableSorting: true,
  }),
  columnHelper.accessor('companyName', {
    header: 'Company',
    size: 180,
    cell: (info) => <span className="text-sm text-ink-muted truncate block">{info.getValue()}</span>,
    enableSorting: true,
  }),
  columnHelper.accessor('sector', {
    header: 'Sector',
    size: 130,
    cell: (info) => <span className="text-xs text-ink-faint">{info.getValue()}</span>,
    enableSorting: true,
  }),
  columnHelper.accessor('lastPrice', {
    header: 'LTP',
    size: 120,
    cell: (info) => <PriceCell value={info.getValue()} />,
    enableSorting: true,
  }),
  columnHelper.accessor('changePercent', {
    header: '% Chg',
    size: 110,
    cell: (info) => <ChangeCell value={info.getValue()} />,
    enableSorting: true,
  }),
  columnHelper.accessor('volume', {
    header: 'Volume',
    size: 100,
    cell: (info) => <VolumeCell value={info.getValue()} />,
    enableSorting: true,
  }),
  columnHelper.accessor('marketCap', {
    header: 'Mkt Cap',
    size: 120,
    cell: (info) => <MarketCapCell value={info.getValue()} />,
    enableSorting: true,
  }),
  columnHelper.accessor('pe', {
    header: 'P/E',
    size: 80,
    cell: (info) => <span className="tabular font-mono text-sm text-ink-muted">{info.getValue() === null ? '—' : info.getValue()!.toFixed(1)}</span>,
    enableSorting: true,
  }),
  columnHelper.accessor('roe', {
    header: 'ROE %',
    size: 90,
    cell: (info) => <span className="tabular font-mono text-sm text-ink-muted">{info.getValue().toFixed(1)}</span>,
    enableSorting: true,
  }),
  columnHelper.accessor('debtToEquity', {
    header: 'D/E',
    size: 80,
    cell: (info) => <span className="tabular font-mono text-sm text-ink-muted">{info.getValue().toFixed(2)}</span>,
    enableSorting: true,
  }),
  columnHelper.accessor('rsi14', {
    header: 'RSI',
    size: 80,
    cell: (info) => <RSICell value={info.getValue()} />,
    enableSorting: true,
  }),
  columnHelper.accessor('macdSignal', {
    header: 'MACD',
    size: 100,
    cell: (info) => {
      const v = info.getValue();
      return (
        <span className={v === 'Bullish' ? 'text-positive text-xs' : v === 'Bearish' ? 'text-negative text-xs' : 'text-ink-faint text-xs'}>{v}</span>
      );
    },
    enableSorting: true,
  }),
  columnHelper.accessor('marketCapCategory', {
    header: 'Cap',
    size: 90,
    cell: (info) => <span className="text-xs text-ink-faint">{info.getValue().replace(' Cap', '')}</span>,
    enableSorting: true,
  }),
];
