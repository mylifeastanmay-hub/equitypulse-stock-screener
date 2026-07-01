# ARCHITECTURE.md

## Component Hierarchy

```
RootLayout (app/layout.tsx)
└─ QueryProvider                     # React Query client
   └─ ScreenerPage (app/page.tsx)
      ├─ Header                      # search, watchlist toggle, connection pill
      ├─ TickerTape                  # live scrolling price tape (signature element)
      └─ flex row
         ├─ FilterPanel              # accordion: Fundamentals / Market Data /
         │                           #   Classification / Technical / Custom
         │                           #   + saved screener presets + active chips
         ├─ DataGrid                 # TanStack Table + TanStack Virtual
         │  └─ cells.tsx              # PriceCell, ChangeCell, VolumeCell,
         │                            #   MarketCapCell, RSICell, SymbolCell
         └─ StockChart               # Lightweight Charts candlesticks +
                                       #   SMA/EMA/Bollinger overlays + RSI subpane
                                       #   + Volume Profile side panel
```

## State Management Flow

Three categories of state, each handled by the tool best suited to it (per the
brief's own Section A5 rationale):

```
┌─────────────────┐     fetch('/api/stocks')      ┌──────────────────────┐
│  React Query     │ ─────────────────────────────▶│ Next.js API route     │
│  (server state)  │◀───────────────────────────── │ generateMockStocks() │
└────────┬─────────┘        5,000 stocks JSON       └──────────────────────┘
         │
         │ universe
         ▼
┌──────────────────────────────────────────────┐
│  useStockScreener()                          │
│   1. merge live WS ticks onto universe       │
│   2. apply watchlist-only scope              │
│   3. run filterStocks() + sortStocks()       │
└────────┬──────────────────────────────────────┘
         │ filtered + sorted Stock[]
         ▼
┌──────────────────┐        ┌───────────────────────────┐
│  DataGrid         │        │  Zustand store             │
│  (TanStack Virtual)│◀──────│  - activeFilters            │
└──────────────────┘  reads │  - sortConfig                │
                       state │  - selectedSymbol            │
┌──────────────────┐        │  - watchlist (persisted)     │
│  WebSocket client │───────▶│  - livePrices (Map, batched)│
│  (real ws server)  │ rAF-  │  - connectionStatus          │
└──────────────────┘ batched└───────────────────────────┘
```

- **Server state** (the 5,000-stock universe, OHLCV history) → React Query.
  Cached for 5 minutes; the API route itself also memoizes via a module-level
  cache in `generateMockStocks` so repeated calls don't regenerate data.
- **Client state** (filters, sort, selection, UI toggles) → Zustand, plain.
- **Real-time state** (live prices, connection status) → Zustand + `immer`
  middleware, written to in batches via `requestAnimationFrame` so a burst of
  WebSocket messages collapses into a single re-render per frame instead of one
  re-render per tick.

## Decision Log

| Decision | Why |
|---|---|
| **Zustand over Redux** | Brief's own Section A5 specifies it; minimal boilerplate, selector-based subscriptions keep re-renders scoped to the slice of state a component actually reads. |
| **TanStack Virtual over rendering all rows** | 5,000+ DOM rows would tank LCP/TTI; windowed rendering keeps the DOM node count roughly constant regardless of universe size. |
| **Real `ws` server, not a setInterval mock** | The brief (A4.1/A4.2) asks for an actual WebSocket simulation layer with reconnection logic — a genuine socket exercises that code path honestly, rather than faking it with a timer that never disconnects. |
| **Indicators implemented from scratch (no library)** | Explicitly required by Section A3.2 "to demonstrate understanding of the mathematics." Verified against the brief's own worked examples in `__tests__/lib/indicators.test.ts`. |
| **lightweight-charts v4.x, not v5** | v5 changed the series-creation API (`chart.addSeries(Type, opts)` vs `chart.addCandlestickSeries()`); the brief's own code samples use the v4-style API, so v4 was pinned to match it and avoid a rewrite. |
| **RSI as a second price scale on the same chart, not a second chart instance** | Simpler to keep the time axis perfectly synced; trades off a "true" separate pane (two stacked chart instances) for less plumbing. Documented as a scoped simplification. |
| **Volume Profile as a side panel of divs, not a chart-native histogram** | lightweight-charts v4 has no first-class horizontal-histogram series; building one requires the custom series/primitives API which is materially more work for a single indicator. The bars are computed by the real `calculateVolumeProfile()` function — only the rendering is simplified. |
| **No real authentication / backend** | Out of scope — explicitly a front-end project against a mock API layer. |

## Known Scope Limitations (honest accounting)

- Filter UI currently exposes ~24 of the ~30 criteria listed in Section A6.1 (all
  numeric/categorical fields the mock generator produces); the engine itself
  (`filterStocks`) is generic over any `keyof Stock` field and operator, so adding
  the remaining few is a data-entry change to `filterDefinitions.ts`, not an
  engine change.
- Column pinning, full ARIA grid live-region wiring, CSV/PDF export, dark/light
  theme switch, command palette, and Storybook were deprioritized in favor of a
  working core (grid + filters + chart + real WebSocket + tests) given the scope
  of a single delivery pass. They're straightforward additions on top of the
  existing architecture — see README "Next Steps".
- Volume Profile recomputes from the full fetched history rather than the
  currently visible (zoomed/panned) range, per the brief's note that this should
  update on visible-range change. Listening to `subscribeVisibleLogicalRangeChange`
  and recalculating from visible bars only is the natural next step.
