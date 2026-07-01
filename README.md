# EquityPulse — Real-Time Stock Screener

A production-leaning stock screener for a 5,000-stock NSE/BSE-style universe:
virtualized data grid, a 24-criterion filter engine, candlestick charts with five
from-scratch technical indicators, and a real WebSocket layer simulating live
price ticks. Built for the Zetheta "Front End Developer — Real Time Stock
Screener" project brief.

> **Note:** all market data is synthetically generated (geometric Brownian
> motion + sector-correlated shocks). This does not connect to, and is not
> intended to resemble, any real brokerage or live market feed.

## Stack

Next.js 14 (App Router) · React 18 · TypeScript (strict) · Tailwind CSS ·
Zustand + immer · TanStack Table/Virtual/Query · Lightweight Charts v4 ·
`ws` (real WebSocket server) · Vitest

## Quick Start

```bash
npm install

# Terminal 1 — Next.js app
npm run dev

# Terminal 2 — WebSocket price simulation server
npm run dev:ws

# or both at once:
npm run dev:all
```

Open http://localhost:3000. The app works without the WS server running (you'll
just see static prices and an "Offline" status pill that keeps retrying with
exponential backoff).

```bash
npm run build   # production build
npm test        # vitest — 33 tests across indicators, filter engine, mock data
npm run lint
```

### Environment Variables

See `.env.example`:

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:3001` | WebSocket server the client connects to |
| `WS_PORT` | `3001` | Port the standalone WS server listens on |

## What's Implemented

- **Data grid** — TanStack Table + TanStack Virtual, fixed 36px rows, overscan
  12, fixed header, click-to-sort, memoized cell renderers with flash-on-change
  animation for price/change cells.
- **Filter engine** — generic predicate pipeline (`src/lib/filterEngine.ts`)
  supporting `eq/neq/gt/gte/lt/lte/between/in/notIn`, short-circuit AND
  evaluation, selectivity-based reordering, stable sort. ~24 of the spec's 30+
  criteria are wired into the UI across Fundamentals / Market Data /
  Classification / Technical / Custom; the engine itself is data-driven so
  adding the rest is a config change, not new code (`filterDefinitions.ts`).
  4 saved screener presets (Value Stocks, Growth Momentum, Large Cap Quality,
  Technical Breakout) from the brief.
- **Charting** — candlestick chart (Lightweight Charts) with SMA(20/50/200),
  EMA(12/26), Bollinger Bands, RSI(14) on a secondary price scale, and a
  Volume Profile side panel — all five indicators implemented from scratch in
  `src/lib/indicators.ts` (no indicator library), unit-tested against the
  brief's own Appendix B worked examples.
- **Real-time layer** — an actual `ws` WebSocket server
  (`src/server/ws-server.ts`) simulating geometric Brownian motion with
  sector-correlated shocks and session-aware volatility (higher near
  open/close). Client hook handles reconnection with exponential backoff
  (1s→16s) and batches incoming ticks via `requestAnimationFrame` before
  writing to the store.
- **State** — React Query for server state (universe + history, 5min
  staleTime), Zustand+immer for client/real-time state, watchlist persisted
  to `localStorage`.
- **Mock API layer** — `/api/stocks` and `/api/stocks/[symbol]/history` return
  the spec's `{ success, data, meta }` envelope with server execution timing.
- **Keyboard shortcuts** — `/` focus search, `F` toggle filters, `C` toggle
  chart, `Esc` clear search.
- **Tests** — 33 Vitest tests: indicator math (verified against the brief's
  worked examples), filter engine (every operator, null handling, presets,
  <200ms performance assertion), and mock-data correlation rules
  (beta-vs-marketcap, debt/equity-vs-sector, growth-vs-P/E).

## Scope Notes (read before assuming something is missing)

This was built in a single focused pass rather than the brief's full 15-day
schedule. Deliberately out of scope for this pass, with the reasoning and a
path to add them documented in `ARCHITECTURE.md`:

- Full WAI-ARIA grid live-region wiring, column pinning/resize, CSV/PDF export,
  dark/light theme switch, command palette, Storybook, offline/IndexedDB cache.
- Lighthouse/Core Web Vitals/scroll-FPS numbers — see `PERFORMANCE_REPORT.md`
  for what *was* measured (filter/sort timing, bundle size, test results) and
  exact steps to capture the browser-only metrics yourself.
- The remaining ~6 filter criteria from the spec's 30-row table (engine
  supports them already; just not exposed as UI controls yet).

## Project Docs

- `ARCHITECTURE.md` — component hierarchy, state flow diagram, decision log.
- `PERFORMANCE_REPORT.md` — real measured benchmarks + what still needs a
  browser to capture.
- `ERRATA.md` — the brief's own Section A11.3 bonus challenge: three
  deliberate errors planted in the PDF itself. Two found and explained
  (WebSocket reconnect-after-unmount bug, undefined `IndicatorConfig` type);
  third not conclusively located — see the file for what was checked.

## Repository Structure

```
src/
  app/                    # Next.js App Router pages + API routes
  components/
    DataGrid/             # table, virtualization, cell renderers
    Chart/                # candlestick + indicators
    FilterPanel/          # filter UI + declarative filter definitions
    Layout/               # header, ticker tape
  hooks/                  # useStockData, useStockScreener, useWebSocket
  lib/                    # indicators, filterEngine, mockDataGenerator,
                           #   priceSimulator, format (Indian numbering)
  server/                 # standalone ws-server.ts
  stores/                 # Zustand store
  types/                  # Stock, FilterConfig, OHLCV, etc.
  __tests__/lib/          # Vitest suites
```
