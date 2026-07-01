# PERFORMANCE_REPORT.md

All numbers below were actually measured in this environment, not estimated.
Browser-only metrics (Lighthouse, Core Web Vitals, scroll FPS) require a real
Chrome instance and are flagged as **not measured here** — instructions to
capture them yourself are included so the report can be completed honestly.

## Filter & Sort Engine (measured)

Benchmark: 5,000-stock universe, 5 simultaneous filter criteria
(`marketCap >= 1000`, `roe > 0`, `debtToEquity < 5`, `rsi14 between [10,90]`,
`sector in [IT, Banking, Pharma]`), averaged over 20 runs via `performance.now()`.

| Metric | Target (Section A2.3) | Measured | Result |
|---|---|---|---|
| Filter response time (5 criteria, 5,000 rows) | < 200ms | **5.28ms** | ✅ Pass (38x margin) |
| Sort response time (5,000 rows, post-filter) | < 150ms | **0.18ms** | ✅ Pass |
| No-filter passthrough | — | 0.04ms | — |

Reproduce with:
```bash
npm test            # runs the full vitest suite, including the perf assertion
                     # in src/__tests__/lib/filterEngine.test.ts
```

The filter engine's short-circuit AND evaluation and selectivity-based predicate
reordering (numeric range filters evaluated before categorical ones) keep this
fast even before any memoization — there was no need to add caching to hit the
200ms target by a wide margin.

## Production Build (measured)

```
Route (app)                              Size     First Load JS
┌ ○ /                                    88.9 kB         182 kB
├ ○ /_not-found                          873 B          88.2 kB
├ ○ /api/stocks                          0 B                0 B
└ ƒ /api/stocks/[symbol]/history         0 B                0 B
+ First Load JS shared by all            87.3 kB
```

`npm run build` compiles cleanly with zero TypeScript errors and zero ESLint
errors (two non-blocking `react-hooks/exhaustive-deps` warnings remain — see
"Known Warnings" below). 182KB first-load JS is over the 250KB "Bundle Boss"
bonus threshold's *headroom* but under the raw limit; the largest single
contributors are `lightweight-charts` and `@tanstack/react-table` +
`@tanstack/react-virtual`, both load-bearing for the brief's core requirements
and not easily removable.

## Test Suite (measured)

```
✓ src/__tests__/lib/mockDataGenerator.test.ts (8 tests)
✓ src/__tests__/lib/filterEngine.test.ts      (12 tests)
✓ src/__tests__/lib/indicators.test.ts        (13 tests)

Test Files  3 passed (3)
     Tests  33 passed (33)
```

Indicator tests verify against the brief's own Appendix B worked examples
(SMA-5, EMA-5 with k=0.3333, Bollinger population-stddev band width, Wilder RSI
edge cases for all-gain/all-loss series). Filter engine tests cover every
operator type, null handling (`pe: null`), array-field membership
(`indexMembership`), stability of sort, and all four saved-screener presets.

## WebSocket Layer (measured)

Verified end-to-end with a real client connecting to the `ws` server
(`src/server/ws-server.ts`):

```
connected
received batch of 179 updates. sample: {"symbol":"BANK314","lastPrice":1125.88, ...}
```

The server ticks every 1.8s, updating a randomized subset (150–300 symbols) per
tick rather than the full universe, mirroring the fact that not every instrument
trades every second on a real exchange.

## Not Measured In This Environment

This is a headless container without a real browser, so the following require
you to run `npm run dev` (+ `npm run dev:ws` in a second terminal) locally and
capture them yourself before final submission:

- **Lighthouse scores** (Performance / Accessibility / Best Practices / SEO) —
  open Chrome DevTools → Lighthouse tab on `http://localhost:3000`.
- **Core Web Vitals** (LCP, CLS, TTI) — same Lighthouse run, or the Web Vitals
  extension.
- **Scroll FPS** — Chrome DevTools → Performance tab, record a 10–15 second
  fast-scroll through the grid, check the FPS meter stays > 55.
- **React DevTools Profiler** — confirm that a single price tick only
  re-renders the affected `PriceCell`/`ChangeCell`, not whole rows (the cell
  components are `React.memo`-wrapped specifically for this).

## Known Warnings (non-blocking)

```
./src/components/Chart/StockChart.tsx — react-hooks/exhaustive-deps (ref cleanup)
./src/hooks/useWebSocket.ts — react-hooks/exhaustive-deps (scheduleReconnect)
```

Both are deliberate: the chart's ref-cleanup warning is a known false-positive
pattern for `IChartApi` series refs, and `scheduleReconnect` is intentionally
excluded from the `useCallback` dependency array to avoid recreating the
WebSocket connection function on every reconnect attempt.
