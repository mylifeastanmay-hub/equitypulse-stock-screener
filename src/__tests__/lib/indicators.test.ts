import { describe, it, expect } from 'vitest';
import { calculateSMA, calculateEMA, calculateBollinger, calculateRSI, calculateVolumeProfile, calculateATR } from '@/lib/indicators';
import type { OHLCV } from '@/types/stock';

describe('calculateSMA', () => {
  it('matches the worked example from the brief (SMA-5)', () => {
    const prices = [100, 102, 104, 103, 105, 107, 106, 108, 110, 109];
    const sma5 = calculateSMA(prices, 5);
    expect(sma5[4]).toBeCloseTo(102.8);
    expect(sma5[5]).toBeCloseTo(104.2);
    expect(sma5[6]).toBeCloseTo(105.0);
    expect(sma5[7]).toBeCloseTo(105.8);
    expect(sma5[8]).toBeCloseTo(107.2);
    expect(sma5[9]).toBeCloseTo(108.0);
  });

  it('is undefined before the period is satisfied', () => {
    const sma5 = calculateSMA([10, 12, 14], 5);
    expect(sma5[0]).toBeUndefined();
    expect(sma5[2]).toBeUndefined();
  });

  it('handles a period of 1 (pass-through)', () => {
    const sma1 = calculateSMA([42, 43, 44], 1);
    expect(sma1[0]).toBe(42);
    expect(sma1[2]).toBe(44);
  });
});

describe('calculateEMA', () => {
  it('seeds with SMA and matches the worked example from the brief', () => {
    const prices = [100, 102, 104, 103, 105, 107, 106, 108, 110, 109];
    const ema5 = calculateEMA(prices, 5);
    expect(ema5[4]).toBeCloseTo(102.8); // seeded with SMA(5)
    expect(ema5[5]).toBeCloseTo(104.2, 1); // 107*0.3333 + 102.8*0.6667
  });

  it('is undefined when fewer points than the period exist', () => {
    const ema = calculateEMA([1, 2], 5);
    expect(ema.every((v) => v === undefined)).toBe(true);
  });
});

describe('calculateBollinger', () => {
  it('places price action within the bands for a low-volatility series', () => {
    const prices = Array.from({ length: 25 }, (_, i) => 100 + Math.sin(i) * 0.5);
    const { middle, upper, lower } = calculateBollinger(prices, 20, 2);
    const i = 24;
    expect(middle[i]).toBeDefined();
    expect(upper[i]!).toBeGreaterThan(middle[i]!);
    expect(lower[i]!).toBeLessThan(middle[i]!);
  });

  it('uses population standard deviation (band width matches manual calc)', () => {
    const prices = [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 30];
    const { upper, lower, middle } = calculateBollinger(prices, 20, 2);
    // mean = 11, population stddev for nineteen 10s and one 30 computed manually:
    const mean = (19 * 10 + 30) / 20;
    const variance = (19 * (10 - mean) ** 2 + (30 - mean) ** 2) / 20;
    const stdDev = Math.sqrt(variance);
    expect(middle[19]).toBeCloseTo(mean, 5);
    expect(upper[19]).toBeCloseTo(mean + 2 * stdDev, 5);
    expect(lower[19]).toBeCloseTo(mean - 2 * stdDev, 5);
  });
});

describe('calculateRSI', () => {
  it('returns 100 when there are no losses in the lookback window', () => {
    const prices = Array.from({ length: 20 }, (_, i) => 100 + i); // strictly increasing
    const rsi = calculateRSI(prices, 14);
    expect(rsi[14]).toBe(100);
  });

  it('returns 0 when there are no gains in the lookback window', () => {
    const prices = Array.from({ length: 20 }, (_, i) => 100 - i); // strictly decreasing
    const rsi = calculateRSI(prices, 14);
    expect(rsi[14]).toBe(0);
  });

  it('produces a mid-range value for a mixed series', () => {
    const prices = [100, 101, 99, 102, 98, 103, 97, 104, 96, 105, 95, 106, 94, 107, 93];
    const rsi = calculateRSI(prices, 14);
    expect(rsi[14]).toBeGreaterThan(0);
    expect(rsi[14]).toBeLessThan(100);
  });
});

describe('calculateVolumeProfile', () => {
  it('distributes volume across the price range and conserves total volume', () => {
    const candles: OHLCV[] = [
      { time: 1, open: 100, high: 105, low: 95, close: 102, volume: 1000 },
      { time: 2, open: 102, high: 110, low: 100, close: 108, volume: 2000 },
    ];
    const profile = calculateVolumeProfile(candles, 10);
    const total = profile.reduce((sum, b) => sum + b.volume, 0);
    expect(total).toBeCloseTo(3000, 0);
    expect(profile.length).toBe(10);
  });

  it('returns an empty array for no candles', () => {
    expect(calculateVolumeProfile([], 10)).toEqual([]);
  });
});

describe('calculateATR', () => {
  it('produces a defined value once the period is satisfied', () => {
    const candles: OHLCV[] = Array.from({ length: 20 }, (_, i) => ({
      time: i,
      open: 100,
      high: 102,
      low: 98,
      close: 100 + (i % 2),
      volume: 1000,
    }));
    const atr = calculateATR(candles, 14);
    expect(atr[13]).toBeDefined();
    expect(atr[13]!).toBeGreaterThan(0);
  });
});
