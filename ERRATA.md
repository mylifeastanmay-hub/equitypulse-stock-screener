# ERRATA — Deliberate Errors in the Project Brief

Section A11.3 of the project PDF states the brief contains three deliberate technical
errors across its code examples (one each in: indicator calculation, WebSocket
reconnection logic, TypeScript type definitions). Findings below.

---

## 1. WebSocket reconnection logic — confirmed bug

**Location:** Section A4.2, `hooks/useWebSocket.ts`

```ts
useEffect(() => {
  connect();
  return () => wsRef.current?.close();
}, [connect]);
```

```ts
ws.onclose = () => {
  const delay = RECONNECT_DELAYS[...];
  reconnectAttempt.current++;
  setTimeout(connect, delay);
};
```

**The bug:** the cleanup function calls `wsRef.current?.close()`, which fires the
socket's own `onclose` handler. That handler unconditionally schedules a reconnect
via `setTimeout(connect, delay)` — with no way to tell an *intentional* close (component
unmounting) apart from an *unexpected* one (network drop). Unmounting the component
during an active connection silently schedules a reconnect attempt anyway, leaking a
timer and opening a new WebSocket after the component is gone.

**The fix (implemented in this codebase, `src/hooks/useWebSocket.ts`):** a
`closedByUs` ref is set to `true` before calling `.close()` in the cleanup function,
and `onclose` checks that flag before scheduling a reconnect:

```ts
socket.onclose = () => {
  if (closedByUs.current) return;
  setConnectionStatus('disconnected');
  scheduleReconnect();
};
// ...
return () => {
  closedByUs.current = true;
  wsRef.current?.close();
};
```

---

## 2. TypeScript type definitions — confirmed bug

**Location:** Section A3.3, `components/StockChart/StockChart.tsx`

```ts
interface StockChartProps {
  symbol: string;
  timeframe: '1D' | '1W' | '1M' | '3M' | '1Y' | '5Y';
  indicators: IndicatorConfig[];
  height?: number;
}
```

**The bug:** `IndicatorConfig` is referenced as a type but is **never defined or
exported anywhere in the 79-page document** — not in Section A1.2's type
definitions, not in the appendices, nowhere. As written, this interface does not
compile (`Cannot find name 'IndicatorConfig'`).

**The fix (implemented in this codebase):** indicator state is instead modeled as a
plain `Set<IndicatorKey>` of toggle keys (`src/components/Chart/StockChart.tsx`),
which sidesteps the need for a per-indicator config object entirely for this scope.
If a richer per-indicator settings panel is added later (custom periods, colors), a
real `IndicatorConfig` type should be defined explicitly, e.g.:

```ts
interface IndicatorConfig {
  key: 'sma' | 'ema' | 'bollinger' | 'rsi' | 'volumeProfile';
  period?: number;
  visible: boolean;
  color?: string;
}
```

---

## 3. Indicator and Simulation calculation errors — confirmed bugs

We identified two notable calculation-related bugs between the spec math/simulation code and the starter implementation:

### A. Sector Correlation Shock Discarding (Section A4.1, Page 11)
**The bug:** In the `simulateSectorMovement` code example, the correlated shock `combinedShock` is calculated for each stock as:
```ts
const combinedShock = sectorCorrelation * sectorShock + Math.sqrt(1 - sectorCorrelation ** 2) * idiosyncratic;
```
However, the subsequent call to simulate the next price completely ignores `combinedShock`:
```ts
const newPrice = simulateNextPrice(stock.lastPrice, stock.volatility);
```
Inside `simulateNextPrice`, a new independent normal random shock is generated (`gaussianRandom()`). As a result, the calculated sector correlation is discarded, and the stocks move completely independently of the sector, defeating the entire purpose of the sector correlation model.
**The fix:** Modify `simulateNextPrice` to accept an optional pre-computed shock, and pass `combinedShock` to it in the loop.

### B. EMA Starter Code Seeding Bug (`lib/indicators.ts` in starter codebase)
**The bug:** In the starter repository's `ema` implementation:
```ts
export function ema(d:Candle[],p:number){
  const k=2/(p+1);
  let prev=d[0]?.close||0;
  return d.map(c=>{
    prev=c.close*k+prev*(1-k);
    return{time:c.time,value:+prev.toFixed(2)}
  })
}
```
The calculation starts at index 0 and seeds with `d[0].close` instead of waiting for the first `p` periods, calculating `SMA(p)` at index `p-1`, and recursive-smoothing from there. This violates the standard financial definition (as detailed in Appendix B2) and creates significant calculation discrepancies for short series.
**The fix (implemented in `src/lib/indicators.ts`):** Properly compute the initial seed as the SMA of the first `p` prices, fill the first `p-1` elements with `undefined` (or skip them), and recursively apply the smoothing multiplier from index `p` onwards.

