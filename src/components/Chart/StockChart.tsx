'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import { createChart, type IChartApi, type ISeriesApi, type UTCTimestamp, ColorType, LineStyle } from 'lightweight-charts';
import type { OHLCV, Stock } from '@/types/stock';
import { calculateSMA, calculateEMA, calculateBollinger, calculateRSI, calculateVolumeProfile } from '@/lib/indicators';
import { formatINR, formatPercent, clsx } from '@/lib/format';
import { useStockStore } from '@/stores/stockStore';

type IndicatorKey = 'sma20' | 'sma50' | 'sma200' | 'ema12' | 'ema26' | 'bollinger' | 'rsi';

const INDICATOR_META: Record<IndicatorKey, { label: string; color: string }> = {
  sma20: { label: 'SMA 20', color: '#6C5CE7' },
  sma50: { label: 'SMA 50', color: '#F5A623' },
  sma200: { label: 'SMA 200', color: '#3FA9F5' },
  ema12: { label: 'EMA 12', color: '#1FD18C' },
  ema26: { label: 'EMA 26', color: '#FF5C72' },
  bollinger: { label: 'Bollinger', color: '#8B7CF6' },
  rsi: { label: 'RSI (14)', color: '#F5A623' },
};

interface StockChartProps {
  stock: Stock;
  candles: OHLCV[];
  isLoading: boolean;
}

export function StockChart({ stock, candles, isLoading }: StockChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const overlaySeriesRef = useRef<Map<string, ISeriesApi<'Line'>>>(new Map());

  const [active, setActive] = useState<Set<IndicatorKey>>(new Set<IndicatorKey>(['sma50', 'sma200', 'rsi']));
  const livePrices = useStockStore((s) => s.livePrices[stock.symbol]);

  const closes = useMemo(() => candles.map((c) => c.close), [candles]);

  function toggle(key: IndicatorKey) {
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  // Initialise chart once.
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#64748B',
        fontFamily: 'var(--font-mono)',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#E2E8F0' },
        horzLines: { color: '#E2E8F0' },
      },
      crosshair: { mode: 0 },
      timeScale: { timeVisible: true, secondsVisible: false, borderColor: '#E2E8F0' },
      rightPriceScale: { borderColor: '#E2E8F0' },
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#10B981',
      downColor: '#EF4444',
      borderUpColor: '#10B981',
      borderDownColor: '#EF4444',
      wickUpColor: '#10B981',
      wickDownColor: '#EF4444',
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;

    return () => {
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      overlaySeriesRef.current.clear();
    };
  }, []);

  // Handle container resizing dynamically to prevent squeezed chart canvas issues.
  useEffect(() => {
    const chart = chartRef.current;
    const container = containerRef.current;
    if (!chart || !container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      if (entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      chart.resize(width, height);
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []);

  // Push candle data whenever the symbol/history changes.
  useEffect(() => {
    if (!candleSeriesRef.current || candles.length === 0) return;
    candleSeriesRef.current.setData(
      candles.map((c) => ({ time: c.time as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close })),
    );
    chartRef.current?.timeScale().fitContent();
  }, [candles]);

  // Live-tick update: nudge the last candle's close so the chart reflects WebSocket data.
  useEffect(() => {
    if (!livePrices || !candleSeriesRef.current || candles.length === 0) return;
    const last = candles[candles.length - 1];
    candleSeriesRef.current.update({
      time: last.time as UTCTimestamp,
      open: last.open,
      high: Math.max(last.high, livePrices.lastPrice),
      low: Math.min(last.low, livePrices.lastPrice),
      close: livePrices.lastPrice,
    });
  }, [livePrices, candles]);

  // Recompute + redraw overlay indicator series whenever toggles or data change.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || closes.length === 0) return;

    const desired: IndicatorKey[] = ['sma20', 'sma50', 'sma200', 'ema12', 'ema26'];
    for (const key of desired) {
      const isActive = active.has(key);
      let series = overlaySeriesRef.current.get(key);

      if (isActive && !series) {
        series = chart.addLineSeries({ color: INDICATOR_META[key].color, lineWidth: 1, priceLineVisible: false, lastValueVisible: false });
        overlaySeriesRef.current.set(key, series);
      }
      if (!isActive && series) {
        chart.removeSeries(series);
        overlaySeriesRef.current.delete(key);
        continue;
      }
      if (isActive && series) {
        const period = key === 'sma20' ? 20 : key === 'sma50' ? 50 : key === 'sma200' ? 200 : key === 'ema12' ? 12 : 26;
        const values = key.startsWith('sma') ? calculateSMA(closes, period) : calculateEMA(closes, period);
        series.setData(
          values
            .map((v, i) => (v === undefined ? null : { time: candles[i].time as UTCTimestamp, value: v }))
            .filter(Boolean) as { time: UTCTimestamp; value: number }[],
        );
      }
    }

    // Bollinger Bands (two line series: upper + lower)
    const bollKeys = ['bollinger-upper', 'bollinger-lower'];
    if (active.has('bollinger')) {
      const { upper, lower } = calculateBollinger(closes, 20, 2);
      for (const [idx, k] of bollKeys.entries()) {
        let s = overlaySeriesRef.current.get(k);
        if (!s) {
          s = chart.addLineSeries({ color: INDICATOR_META.bollinger.color, lineWidth: 1, lineStyle: LineStyle.Dashed, priceLineVisible: false, lastValueVisible: false });
          overlaySeriesRef.current.set(k, s);
        }
        const series = idx === 0 ? upper : lower;
        s.setData(series.map((v, i) => (v === undefined ? null : { time: candles[i].time as UTCTimestamp, value: v })).filter(Boolean) as { time: UTCTimestamp; value: number }[]);
      }
    } else {
      for (const k of bollKeys) {
        const s = overlaySeriesRef.current.get(k);
        if (s) {
          chart.removeSeries(s);
          overlaySeriesRef.current.delete(k);
        }
      }
    }

    // RSI sub-pane sharing the same chart via a separate price scale pinned to the bottom.
    const rsiKey = 'rsi';
    if (active.has('rsi')) {
      let s = overlaySeriesRef.current.get(rsiKey);
      if (!s) {
        s = chart.addLineSeries({
          color: INDICATOR_META.rsi.color,
          lineWidth: 2,
          priceScaleId: 'rsi',
          priceLineVisible: false,
          lastValueVisible: true,
        });
        chart.priceScale('rsi').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 }, borderVisible: false });
        overlaySeriesRef.current.set(rsiKey, s);
      }
      const rsiValues = calculateRSI(closes, 14);
      s.setData(rsiValues.map((v, i) => (v === undefined ? null : { time: candles[i].time as UTCTimestamp, value: v })).filter(Boolean) as { time: UTCTimestamp; value: number }[]);
    } else {
      const s = overlaySeriesRef.current.get(rsiKey);
      if (s) {
        chart.removeSeries(s);
        overlaySeriesRef.current.delete(rsiKey);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, closes, candles]);

  const volumeProfile = useMemo(() => calculateVolumeProfile(candles, 24), [candles]);
  const maxVol = Math.max(1, ...volumeProfile.map((b) => b.volume));

  const livePrice = livePrices?.lastPrice ?? stock.lastPrice;
  const liveChange = livePrices?.changePercent ?? stock.changePercent;

  return (
    <div className="flex flex-col h-full bg-bg-surface rounded-lg border border-border overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <div>
          <div className="flex items-baseline gap-2">
            <h3 className="font-display text-base font-semibold text-ink">{stock.symbol}</h3>
            <span className="text-xs text-ink-faint truncate max-w-[160px]">{stock.companyName}</span>
          </div>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="font-mono text-lg tabular text-ink">{formatINR(livePrice)}</span>
            <span className={clsx('font-mono text-xs tabular', liveChange >= 0 ? 'text-positive' : 'text-negative')}>{formatPercent(liveChange)}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 justify-end max-w-[55%]">
          {(Object.keys(INDICATOR_META) as IndicatorKey[]).map((key) => (
            <button
              key={key}
              onClick={() => toggle(key)}
              className={clsx(
                'text-[10px] px-1.5 py-0.5 rounded border transition-colors',
                active.has(key) ? 'border-accent-bright text-accent-bright bg-accent/15' : 'border-border text-ink-faint hover:text-ink-muted',
              )}
              style={active.has(key) ? { borderColor: INDICATOR_META[key].color, color: INDICATOR_META[key].color } : undefined}
            >
              {INDICATOR_META[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        <div className="flex-1 relative min-h-0">
          {isLoading && <div className="absolute inset-0 flex items-center justify-center text-ink-faint text-sm">Loading chart…</div>}
          <div ref={containerRef} className="w-full h-full" />
        </div>

        {/* Volume Profile side panel */}
        <div className="w-20 border-l border-border-subtle flex flex-col-reverse p-1 gap-px shrink-0" aria-label="Volume profile">
          {volumeProfile.map((bucket, i) => (
            <div key={i} className="flex items-center h-[1px] flex-1" title={`₹${bucket.priceLow.toFixed(0)}–${bucket.priceHigh.toFixed(0)}`}>
              <div className="h-[60%] bg-accent/40" style={{ width: `${(bucket.volume / maxVol) * 100}%` }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
