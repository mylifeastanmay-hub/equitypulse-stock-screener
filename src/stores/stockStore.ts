import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import type { FilterConfig, PriceUpdate, SortConfig } from '@/types/stock';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

interface StockStore {
  // Filters
  activeFilters: FilterConfig[];
  addFilter: (filter: FilterConfig) => void;
  removeFilter: (filterId: string) => void;
  updateFilter: (filterId: string, patch: Partial<FilterConfig>) => void;
  clearAllFilters: () => void;
  applyPresetFilters: (filters: FilterConfig[]) => void;

  // Sort
  sortConfig: SortConfig;
  setSortConfig: (config: SortConfig) => void;

  // Selection
  selectedSymbol: string | null;
  setSelectedSymbol: (symbol: string | null) => void;

  // Real-time (plain object keyed by symbol, not a Map — avoids needing
  // Immer's MapSet plugin, which has proven flaky across bundler setups)
  livePrices: Record<string, PriceUpdate>;
  batchUpdatePrices: (updates: Map<string, PriceUpdate>) => void;
  connectionStatus: ConnectionStatus;
  setConnectionStatus: (status: ConnectionStatus) => void;

  // Watchlist (persisted) — plain object map instead of a Set, same reason
  watchlist: Record<string, true>;
  toggleWatchlist: (symbol: string) => void;
  watchlistOnly: boolean;
  setWatchlistOnly: (v: boolean) => void;
}

export const useStockStore = create<StockStore>()(
  devtools(
    persist(
      immer((set) => ({
        activeFilters: [],
        addFilter: (filter) =>
          set((state) => {
            state.activeFilters.push(filter);
          }),
        removeFilter: (filterId) =>
          set((state) => {
            state.activeFilters = state.activeFilters.filter((f: FilterConfig) => f.id !== filterId);
          }),
        updateFilter: (filterId, patch) =>
          set((state) => {
            const idx = state.activeFilters.findIndex((f: FilterConfig) => f.id === filterId);
            if (idx >= 0) Object.assign(state.activeFilters[idx], patch);
          }),
        clearAllFilters: () =>
          set((state) => {
            state.activeFilters = [];
          }),
        applyPresetFilters: (filters) =>
          set((state) => {
            state.activeFilters = filters;
          }),

        sortConfig: { column: 'marketCap', direction: 'desc' },
        setSortConfig: (config) =>
          set((state) => {
            state.sortConfig = config;
          }),

        selectedSymbol: null,
        setSelectedSymbol: (symbol) =>
          set((state) => {
            state.selectedSymbol = symbol;
          }),

        livePrices: {},
        batchUpdatePrices: (updates) =>
          set((state) => {
            for (const [symbol, update] of updates) {
              state.livePrices[symbol] = update;
            }
          }),
        connectionStatus: 'connecting',
        setConnectionStatus: (status) =>
          set((state) => {
            state.connectionStatus = status;
          }),

        watchlist: {},
        toggleWatchlist: (symbol) =>
          set((state) => {
            if (state.watchlist[symbol]) delete state.watchlist[symbol];
            else state.watchlist[symbol] = true;
          }),
        watchlistOnly: false,
        setWatchlistOnly: (v) =>
          set((state) => {
            state.watchlistOnly = v;
          }),
      })),
      {
        name: 'stock-screener-store',
        partialize: (state) => ({ watchlist: state.watchlist }),
      },
    ),
    { name: 'stock-store' },
  ),
);