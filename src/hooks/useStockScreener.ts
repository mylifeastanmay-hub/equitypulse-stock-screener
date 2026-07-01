'use client';

import { useMemo } from 'react';
import { useStockUniverse } from './useStockData';
import { useStockStore } from '@/stores/stockStore';
import { filterStocks } from '@/lib/filterEngine';
import type { Stock } from '@/types/stock';

export function useStockScreener() {
  const { data: universe, isLoading, error } = useStockUniverse();
  const activeFilters = useStockStore((s) => s.activeFilters);
  const sortConfig = useStockStore((s) => s.sortConfig);
  const livePrices = useStockStore((s) => s.livePrices);
  const watchlist = useStockStore((s) => s.watchlist);
  const watchlistOnly = useStockStore((s) => s.watchlistOnly);

  // Merge live ticks on top of the static universe without mutating source data.
  const merged: Stock[] = useMemo(() => {
    if (!universe) return [];
    if (Object.keys(livePrices).length === 0) return universe;
    return universe.map((stock) => {
      const tick = livePrices[stock.symbol];
      if (!tick) return stock;
      return {
        ...stock,
        lastPrice: tick.lastPrice,
        previousClose: tick.previousClose,
        changePercent: tick.changePercent,
        changeAbsolute: tick.changeAbsolute,
        volume: tick.volume,
        dayHigh: tick.dayHigh,
        dayLow: tick.dayLow,
        updatedAt: tick.ts,
      };
    });
  }, [universe, livePrices]);

  const scoped = useMemo(() => {
    if (!watchlistOnly) return merged;
    return merged.filter((s) => !!watchlist[s.symbol]);
  }, [merged, watchlistOnly, watchlist]);

  const filtered = useMemo(() => {
    return filterStocks(scoped, activeFilters, sortConfig);
  }, [scoped, activeFilters, sortConfig]);

  return {
    stocks: filtered,
    totalCount: universe?.length ?? 0,
    filteredCount: filtered.length,
    isLoading,
    error,
  };
}
