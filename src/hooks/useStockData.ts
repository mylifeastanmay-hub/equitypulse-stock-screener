'use client';

import { useQuery } from '@tanstack/react-query';
import type { OHLCV, Stock } from '@/types/stock';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta: { total: number; executionTimeMs: number };
}

export function useStockUniverse() {
  return useQuery({
    queryKey: ['stocks', 'universe'],
    queryFn: async () => {
      const res = await fetch('/api/stocks');
      const json: ApiEnvelope<Stock[]> = await res.json();
      return json.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useStockHistory(symbol: string | null) {
  return useQuery({
    queryKey: ['stock', symbol, 'history'],
    queryFn: async () => {
      const res = await fetch(`/api/stocks/${symbol}/history`);
      const json: ApiEnvelope<OHLCV[]> = await res.json();
      return json.data;
    },
    enabled: !!symbol,
    staleTime: 60 * 1000,
  });
}
