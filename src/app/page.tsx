'use client';

import { useEffect, useMemo, useState } from 'react';
import { Header } from '@/components/Layout/Header';
import { TickerTape } from '@/components/Layout/TickerTape';
import { FilterPanel } from '@/components/FilterPanel/FilterPanel';
import { DataGrid } from '@/components/DataGrid/DataGrid';
import { StockChart } from '@/components/Chart/StockChart';
import { useStockScreener } from '@/hooks/useStockScreener';
import { useStockHistory } from '@/hooks/useStockData';
import { useRealtimeUpdates } from '@/hooks/useWebSocket';
import { useStockStore } from '@/stores/stockStore';


export default function ScreenerPage() {
  useRealtimeUpdates();

  const { stocks, totalCount, filteredCount, isLoading } = useStockScreener();
  const selectedSymbol = useStockStore((s) => s.selectedSymbol);
  const setSelectedSymbol = useStockStore((s) => s.setSelectedSymbol);

  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(true);
  const [showChart, setShowChart] = useState(true);

  const searched = useMemo(() => {
    if (!search.trim()) return stocks;
    const q = search.trim().toLowerCase();
    return stocks.filter((s) => s.symbol.toLowerCase().includes(q) || s.companyName.toLowerCase().includes(q));
  }, [stocks, search]);

  const selectedStock = useMemo(
    () => searched.find((s) => s.symbol === selectedSymbol) ?? stocks.find((s) => s.symbol === selectedSymbol),
    [searched, stocks, selectedSymbol],
  );

  const { data: candles, isLoading: chartLoading } = useStockHistory(selectedSymbol);

  // Default to the first row once data loads so the chart panel isn't empty.
  useEffect(() => {
    if (!selectedSymbol && stocks.length > 0) {
      setSelectedSymbol(stocks[0].symbol);
    }
  }, [selectedSymbol, stocks, setSelectedSymbol]);

  // Keyboard shortcuts: "/" focuses search, "f" toggles filters, "c" toggles chart, Escape clears search.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const isTyping = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        document.querySelector<HTMLInputElement>('input[aria-label="Search stocks"]')?.focus();
      } else if (e.key.toLowerCase() === 'f' && !isTyping) {
        setShowFilters((v) => !v);
      } else if (e.key.toLowerCase() === 'c' && !isTyping) {
        setShowChart((v) => !v);
      } else if (e.key === 'Escape' && isTyping) {
        setSearch('');
        target.blur();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Header search={search} onSearchChange={setSearch} />
      <TickerTape stocks={stocks} />

      <div className="flex-1 flex min-h-0">
        {showFilters && <FilterPanel filteredCount={filteredCount} totalCount={totalCount} />}

        <div className="flex-1 flex min-h-0 p-2 gap-2">
          <div className="flex flex-col min-h-0 flex-1">
            {isLoading ? (
              <div className="flex-1 flex items-center justify-center text-ink-faint text-sm bg-bg-surface rounded-lg border border-border">
                Loading 5,000 stocks…
              </div>
            ) : (
              <DataGrid stocks={searched} selectedSymbol={selectedSymbol} onSelectStock={setSelectedSymbol} />
            )}
          </div>

          {showChart && (
            <div className="hidden lg:flex flex-1 min-h-0">
              {selectedStock ? (
                <StockChart stock={selectedStock} candles={candles ?? []} isLoading={chartLoading} />
              ) : (
                <div className="flex-1 flex items-center justify-center text-ink-faint text-sm bg-bg-surface rounded-lg border border-border">
                  Select a stock to view its chart
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <footer className="flex items-center justify-between px-4 py-1.5 border-t border-border bg-bg-surface text-[11px] text-ink-faint">
        <span>EquityPulse — simulated market data for demonstration purposes only</span>
        <span className="flex gap-3">
          <kbd className="font-mono">/ search</kbd>
          <kbd className="font-mono">F filters</kbd>
          <kbd className="font-mono">C chart</kbd>
        </span>
      </footer>
    </div>
  );
}
