import type { OHLCV, VolumeProfileBucket } from '@/types/stock';

/**
 * Simple Moving Average.
 * SMA(n, t) = (1/n) * sum of Close(t-i) for i in [0, n-1]
 * Undefined (NaN-free => omitted as undefined) for indices where t < n-1.
 */
export function calculateSMA(prices: number[], period: number): (number | undefined)[] {
  const result: (number | undefined)[] = new Array(prices.length).fill(undefined);
  if (period <= 0) return result;

  let windowSum = 0;
  for (let i = 0; i < prices.length; i++) {
    windowSum += prices[i];
    if (i >= period) windowSum -= prices[i - period];
    if (i >= period - 1) result[i] = windowSum / period;
  }
  return result;
}

/**
 * Exponential Moving Average.
 * k = 2 / (n + 1); seeded with SMA(n) at the first valid index, then recursive.
 */
export function calculateEMA(prices: number[], period: number): (number | undefined)[] {
  const result: (number | undefined)[] = new Array(prices.length).fill(undefined);
  if (period <= 0 || prices.length < period) return result;

  const k = 2 / (period + 1);
  const sma = calculateSMA(prices, period);
  const seedIndex = period - 1;
  result[seedIndex] = sma[seedIndex];

  for (let i = seedIndex + 1; i < prices.length; i++) {
    const prevEma = result[i - 1] as number;
    result[i] = prices[i] * k + prevEma * (1 - k);
  }
  return result;
}

export interface BollingerResult {
  middle: (number | undefined)[];
  upper: (number | undefined)[];
  lower: (number | undefined)[];
}

/**
 * Bollinger Bands using population standard deviation (divide by n),
 * which is the financial-industry convention for this indicator.
 */
export function calculateBollinger(prices: number[], period = 20, mult = 2): BollingerResult {
  const middle = calculateSMA(prices, period);
  const upper: (number | undefined)[] = new Array(prices.length).fill(undefined);
  const lower: (number | undefined)[] = new Array(prices.length).fill(undefined);

  for (let i = period - 1; i < prices.length; i++) {
    const mean = middle[i] as number;
    let sumSq = 0;
    for (let j = i - period + 1; j <= i; j++) {
      sumSq += (prices[j] - mean) ** 2;
    }
    const stdDev = Math.sqrt(sumSq / period);
    upper[i] = mean + mult * stdDev;
    lower[i] = mean - mult * stdDev;
  }

  return { middle, upper, lower };
}

/**
 * Relative Strength Index using Wilder's smoothing.
 * First average is a plain SMA of the first `period` gains/losses; subsequent
 * averages are smoothed: AvgGain(t) = (AvgGain(t-1) * (n-1) + Gain(t)) / n
 */
export function calculateRSI(prices: number[], period = 14): (number | undefined)[] {
  const result: (number | undefined)[] = new Array(prices.length).fill(undefined);
  if (prices.length <= period) return result;

  const gains: number[] = [0];
  const losses: number[] = [0];
  for (let i = 1; i < prices.length; i++) {
    const delta = prices[i] - prices[i - 1];
    gains.push(Math.max(delta, 0));
    losses.push(Math.abs(Math.min(delta, 0)));
  }

  let avgGain = gains.slice(1, period + 1).reduce((a, b) => a + b, 0) / period;
  let avgLoss = losses.slice(1, period + 1).reduce((a, b) => a + b, 0) / period;

  result[period] = rsiFromAverages(avgGain, avgLoss);

  for (let i = period + 1; i < prices.length; i++) {
    avgGain = (avgGain * (period - 1) + gains[i]) / period;
    avgLoss = (avgLoss * (period - 1) + losses[i]) / period;
    result[i] = rsiFromAverages(avgGain, avgLoss);
  }

  return result;
}

function rsiFromAverages(avgGain: number, avgLoss: number): number {
  if (avgLoss === 0) return 100;
  if (avgGain === 0) return 0;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

/**
 * Volume Profile: distributes each candle's volume proportionally across
 * price buckets spanning its Low..High range, over the supplied (visible) candles.
 */
export function calculateVolumeProfile(candles: OHLCV[], buckets = 30): VolumeProfileBucket[] {
  if (candles.length === 0) return [];

  let priceMin = Infinity;
  let priceMax = -Infinity;
  for (const c of candles) {
    if (c.low < priceMin) priceMin = c.low;
    if (c.high > priceMax) priceMax = c.high;
  }
  if (priceMax <= priceMin) return [];

  const bucketSize = (priceMax - priceMin) / buckets;
  const volumes = new Array(buckets).fill(0);

  for (const c of candles) {
    const lowIdx = Math.max(0, Math.floor((c.low - priceMin) / bucketSize));
    const highIdx = Math.min(buckets - 1, Math.floor((c.high - priceMin) / bucketSize));
    const span = highIdx - lowIdx + 1;
    const perBucket = c.volume / span;
    for (let i = lowIdx; i <= highIdx; i++) {
      volumes[i] += perBucket;
    }
  }

  return volumes.map((volume, i) => ({
    priceLow: priceMin + i * bucketSize,
    priceHigh: priceMin + (i + 1) * bucketSize,
    volume,
  }));
}

/** Average True Range — used for the ATR filter criterion. */
export function calculateATR(candles: OHLCV[], period = 14): (number | undefined)[] {
  const result: (number | undefined)[] = new Array(candles.length).fill(undefined);
  if (candles.length < 2) return result;

  const trueRanges: number[] = [candles[0].high - candles[0].low];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    const prevClose = candles[i - 1].close;
    trueRanges.push(Math.max(c.high - c.low, Math.abs(c.high - prevClose), Math.abs(c.low - prevClose)));
  }

  let sum = trueRanges.slice(0, period).reduce((a, b) => a + b, 0);
  result[period - 1] = sum / period;
  for (let i = period; i < trueRanges.length; i++) {
    sum = sum - trueRanges[i - period] + trueRanges[i];
    result[i] = sum / period;
  }
  return result;
}
