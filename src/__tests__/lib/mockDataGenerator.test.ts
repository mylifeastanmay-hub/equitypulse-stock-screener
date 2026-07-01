import { describe, it, expect } from 'vitest';
import { generateMockStocks, generateOHLCV } from '@/lib/mockDataGenerator';
import { simulateNextPrice, simulateSectorTick } from '@/lib/priceSimulator';

describe('generateMockStocks', () => {
  const stocks = generateMockStocks(5000, 7);

  it('generates the requested count with unique symbols', () => {
    expect(stocks.length).toBe(5000);
    expect(new Set(stocks.map((s) => s.symbol)).size).toBe(5000);
  });

  it('large-cap stocks have tighter beta range than micro-caps (Section B5.2)', () => {
    const largeCapBetas = stocks.filter((s) => s.marketCapCategory === 'Large Cap').map((s) => s.beta);
    const microCapBetas = stocks.filter((s) => s.marketCapCategory === 'Micro Cap').map((s) => s.beta);
    const spread = (arr: number[]) => Math.max(...arr) - Math.min(...arr);
    expect(spread(largeCapBetas)).toBeLessThan(spread(microCapBetas));
  });

  it('banking stocks carry materially higher debt/equity than IT stocks', () => {
    const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const bankingDE = avg(stocks.filter((s) => s.sector === 'Banking').map((s) => s.debtToEquity));
    const itDE = avg(stocks.filter((s) => s.sector === 'IT').map((s) => s.debtToEquity));
    expect(bankingDE).toBeGreaterThan(itDE * 3);
  });

  it('high revenue growth correlates with a higher average P/E', () => {
    const highGrowth = stocks.filter((s) => s.revenueGrowthYoY > 25 && s.pe !== null).map((s) => s.pe as number);
    const lowGrowth = stocks.filter((s) => s.revenueGrowthYoY <= 25 && s.pe !== null).map((s) => s.pe as number);
    const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
    expect(avg(highGrowth)).toBeGreaterThan(avg(lowGrowth));
  });
});

describe('generateOHLCV', () => {
  it('produces ~252 trading days ending at the supplied live price', () => {
    const candles = generateOHLCV(1500, 252, 0.02, 1000000, 11);
    expect(candles.length).toBeGreaterThanOrEqual(250);
    expect(candles[candles.length - 1].close).toBeCloseTo(1500, 0);
  });

  it('every candle satisfies high >= max(open, close) and low <= min(open, close)', () => {
    const candles = generateOHLCV(800, 100, 0.02, 500000, 12);
    for (const c of candles) {
      expect(c.high).toBeGreaterThanOrEqual(Math.max(c.open, c.close) - 0.01);
      expect(c.low).toBeLessThanOrEqual(Math.min(c.open, c.close) + 0.01);
    }
  });
});

describe('simulateNextPrice (GBM)', () => {
  it('never returns a non-positive price', () => {
    for (let i = 0; i < 200; i++) {
      const next = simulateNextPrice(10, 0.05);
      expect(next).toBeGreaterThan(0);
    }
  });
});

describe('simulateSectorTick', () => {
  it('keeps day high/low consistent with the new last price', () => {
    const updates = simulateSectorTick([
      { symbol: 'TEST1', sector: 'IT', lastPrice: 100, previousClose: 99, dayOpen: 99, dayHigh: 101, dayLow: 98, volume: 1000, avgVolume20D: 1000, volatility: 0.02 },
    ]);
    const updated = updates.get('TEST1')!;
    expect(updated.dayHigh).toBeGreaterThanOrEqual(updated.lastPrice);
    expect(updated.dayLow).toBeLessThanOrEqual(updated.lastPrice);
  });
});
