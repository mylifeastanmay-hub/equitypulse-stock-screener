import type { MacdSignal, MarketCapCategory, OHLCV, Sector, Stock, VolumeVsAvg } from '@/types/stock';

// ---------- deterministic-ish RNG helpers ----------

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let rand: () => number = Math.random;

export function seedRandom(seed: number) {
  rand = mulberry32(seed);
}

function normalRandom(): number {
  const u1 = Math.max(rand(), 1e-9);
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function randRange(min: number, max: number): number {
  return min + rand() * (max - min);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}

// ---------- sector reference table (Section B1) ----------

const SECTOR_TABLE: Record<Sector, { weight: number; avgPE: number; avgBeta: number; avgDivYield: number; prefixes: string[] }> = {
  Banking: { weight: 15, avgPE: 18.5, avgBeta: 1.1, avgDivYield: 1.2, prefixes: ['BANK', 'FIN', 'CRED'] },
  IT: { weight: 12, avgPE: 25.0, avgBeta: 0.85, avgDivYield: 1.5, prefixes: ['TECH', 'SOFT', 'DATA'] },
  Pharma: { weight: 10, avgPE: 30.0, avgBeta: 0.7, avgDivYield: 0.8, prefixes: ['PHARMA', 'LIFE', 'BIO'] },
  FMCG: { weight: 8, avgPE: 35.0, avgBeta: 0.6, avgDivYield: 1.8, prefixes: ['CONSUM', 'FOODS', 'HOME'] },
  Auto: { weight: 7, avgPE: 22.0, avgBeta: 1.05, avgDivYield: 1.0, prefixes: ['MOTOR', 'AUTO', 'WHEELS'] },
  Metal: { weight: 6, avgPE: 12.0, avgBeta: 1.4, avgDivYield: 2.5, prefixes: ['STEEL', 'METAL', 'ORE'] },
  Energy: { weight: 6, avgPE: 14.0, avgBeta: 0.95, avgDivYield: 3.0, prefixes: ['POWER', 'OIL', 'GAS'] },
  Realty: { weight: 7, avgPE: 20.0, avgBeta: 1.3, avgDivYield: 0.5, prefixes: ['REALTY', 'BUILD', 'ESTATE'] },
  Telecom: { weight: 4, avgPE: 28.0, avgBeta: 0.9, avgDivYield: 0.3, prefixes: ['TELE', 'NET', 'COMM'] },
  Infrastructure: { weight: 8, avgPE: 18.0, avgBeta: 1.15, avgDivYield: 1.0, prefixes: ['INFRA', 'ROADS', 'CIVIL'] },
  Media: { weight: 4, avgPE: 28.0, avgBeta: 0.9, avgDivYield: 0.3, prefixes: ['MEDIA', 'STUDIO', 'CAST'] },
  Chemicals: { weight: 7, avgPE: 22.0, avgBeta: 0.8, avgDivYield: 1.2, prefixes: ['CHEM', 'POLY', 'AGRO'] },
  Others: { weight: 6, avgPE: 16.0, avgBeta: 1.0, avgDivYield: 1.5, prefixes: ['TEX', 'PAPER', 'GEN'] },
};

const SECTORS = Object.keys(SECTOR_TABLE) as Sector[];
const SECTOR_WEIGHTS = SECTORS.map((s) => SECTOR_TABLE[s].weight);
const TOTAL_WEIGHT = SECTOR_WEIGHTS.reduce((a, b) => a + b, 0);

function weightedSector(): Sector {
  let r = rand() * TOTAL_WEIGHT;
  for (let i = 0; i < SECTORS.length; i++) {
    r -= SECTOR_WEIGHTS[i];
    if (r <= 0) return SECTORS[i];
  }
  return SECTORS[SECTORS.length - 1];
}

const COMPANY_SUFFIXES = ['Ltd', 'Industries', 'Corp', 'Enterprises', 'Group', 'India', 'Holdings', 'Systems'];

function generateMarketCap(category: MarketCapCategory): number {
  switch (category) {
    case 'Large Cap':
      return randRange(50000, 2000000);
    case 'Mid Cap':
      return randRange(10000, 49999);
    case 'Small Cap':
      return randRange(1000, 9999);
    default:
      return randRange(50, 999);
  }
}

function pickCategory(): MarketCapCategory {
  const r = rand();
  if (r < 0.02) return 'Large Cap';
  if (r < 0.1) return 'Mid Cap';
  if (r < 0.4) return 'Small Cap';
  return 'Micro Cap';
}

function indicesFor(category: MarketCapCategory): string[] {
  const idx: string[] = [];
  if (category === 'Large Cap') {
    idx.push('NIFTY 50', 'BSE Sensex');
    if (rand() < 0.3) idx.push('NIFTY Next 50');
  } else if (category === 'Mid Cap') {
    idx.push('NIFTY Midcap 100');
    if (rand() < 0.2) idx.push('NIFTY Next 50');
  } else if (category === 'Small Cap') {
    if (rand() < 0.5) idx.push('NIFTY Smallcap 250');
  }
  return idx;
}

function macdFor(rsi: number): MacdSignal {
  if (rsi > 58) return 'Bullish';
  if (rsi < 42) return 'Bearish';
  return 'Neutral';
}

function volumeVsAvgFor(volume: number, avg: number): VolumeVsAvg {
  const ratio = volume / Math.max(avg, 1);
  if (ratio >= 3) return '3x';
  if (ratio >= 2) return '2x';
  if (ratio >= 1) return 'Above';
  return 'Below';
}

/** Generates one stock record with realistic cross-field correlations (Section B5.2). */
function generateStock(index: number): Stock {
  const sector = weightedSector();
  const sectorInfo = SECTOR_TABLE[sector];
  const marketCapCategory = pickCategory();
  const marketCap = generateMarketCap(marketCapCategory);

  // Market Cap vs Beta: large-cap clusters tightly near 0.5-1.2; micro-cap is noisier.
  const betaRange = marketCapCategory === 'Large Cap' ? [0.5, 1.2] : marketCapCategory === 'Mid Cap' ? [0.4, 1.8] : [0.3, 2.5];
  const beta = clamp(sectorInfo.avgBeta + randRange(betaRange[0] - sectorInfo.avgBeta, betaRange[1] - sectorInfo.avgBeta) * 0.6, 0.2, 2.8);

  // Market Cap vs Promoter Holding
  const promoterHolding =
    marketCapCategory === 'Large Cap' ? randRange(40, 75) : marketCapCategory === 'Mid Cap' ? randRange(30, 80) : randRange(20, 90);

  // Revenue/profit growth, then P/E follows growth (high growth -> higher P/E)
  const revenueGrowthYoY = randRange(-30, 60);
  const profitGrowthYoY = revenueGrowthYoY * randRange(0.6, 1.6) + randRange(-15, 15);
  const isHighGrowth = revenueGrowthYoY > 25;
  const pe = isHighGrowth ? randRange(20, 80) : rand() < 0.08 ? null : randRange(5, 18) * (rand() < 0.05 ? -1 : 1);

  // Debt/Equity vs Sector
  const debtToEquity =
    sector === 'Banking' ? randRange(5, 15) : sector === 'IT' || sector === 'FMCG' ? randRange(0, 0.5) : sector === 'Infrastructure' ? randRange(0.5, 2.0) : randRange(0.1, 1.8);

  const roe = clamp(randRange(-10, 35) + (isHighGrowth ? 5 : 0), -50, 60);
  const roce = clamp(roe + randRange(-5, 8), -50, 70);

  const price = marketCapCategory === 'Large Cap' ? randRange(200, 4500) : marketCapCategory === 'Mid Cap' ? randRange(80, 2500) : randRange(5, 1200);
  const dayVol = randRange(0.005, 0.035) * (1 + beta * 0.4);
  const changePercent = clamp(normalRandom() * dayVol * 100, -20, 20);
  const previousClose = price / (1 + changePercent / 100);
  const dayOpen = previousClose * (1 + normalRandom() * dayVol * 0.4);
  const dayHigh = Math.max(price, dayOpen) * (1 + Math.abs(normalRandom()) * dayVol * 0.3);
  const dayLow = Math.min(price, dayOpen) * (1 - Math.abs(normalRandom()) * dayVol * 0.3);

  const avgVolume20D = Math.round(randRange(50000, 5000000) * (marketCapCategory === 'Large Cap' ? 8 : marketCapCategory === 'Micro Cap' ? 0.3 : 1));
  // Volume vs price-movement correlation: bigger |change| -> bigger volume multiplier
  const volumeMultiplier = 1 + Math.abs(changePercent) / 8;
  const volume = Math.round(avgVolume20D * volumeMultiplier * randRange(0.6, 1.4));

  const week52High = dayHigh * randRange(1.05, 1.6);
  const week52Low = dayLow * randRange(0.4, 0.92);

  // RSI vs recent movement
  const rsiBase = changePercent >= 0 ? randRange(50, 85) : randRange(15, 50);
  const rsi14 = clamp(rsiBase, 1, 99);

  const sma50 = price * randRange(0.9, 1.08);
  const sma200 = price * randRange(0.8, 1.15);
  const atr = price * randRange(0.01, 0.05);

  const sectorPrefix = pick(sectorInfo.prefixes);
  const symbol = `${sectorPrefix}${(index % 999) + 1}`;
  const companyName = `${sectorPrefix.charAt(0)}${sectorPrefix.slice(1).toLowerCase()} ${pick(COMPANY_SUFFIXES)}`;

  return {
    symbol,
    companyName,
    sector,
    industry: `${sector} - General`,
    marketCapCategory,
    indexMembership: indicesFor(marketCapCategory),

    lastPrice: round2(price),
    previousClose: round2(previousClose),
    dayOpen: round2(dayOpen),
    dayHigh: round2(dayHigh),
    dayLow: round2(dayLow),
    changePercent: round2(changePercent),
    changeAbsolute: round2(price - previousClose),
    volume,
    avgVolume20D,
    week52High: round2(week52High),
    week52Low: round2(week52Low),

    marketCap: round2(marketCap),
    pe: pe === null ? null : round2(pe),
    pb: round2(randRange(0.3, 12)),
    dividendYield: round2(clamp(sectorInfo.avgDivYield + randRange(-0.8, 0.8), 0, 8)),
    eps: round2(price / clamp(pe ?? 15, 3, 80)),
    roe: round2(roe),
    roce: round2(roce),
    debtToEquity: round2(debtToEquity),
    currentRatio: round2(randRange(0.5, 4)),
    promoterHolding: round2(promoterHolding),
    revenueGrowthYoY: round2(revenueGrowthYoY),
    profitGrowthYoY: round2(profitGrowthYoY),
    beta: round2(beta),

    rsi14: round2(rsi14),
    sma50: round2(sma50),
    sma200: round2(sma200),
    atr: round2(atr),
    macdSignal: macdFor(rsi14),
    bollingerPosition: price > sma50 * 1.04 ? 'Above' : price < sma50 * 0.96 ? 'Below' : 'Within',
    volumeVsAvg: volumeVsAvgFor(volume, avgVolume20D),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

let cachedUniverse: Stock[] | null = null;

export function generateMockStocks(count = 5000, seed = 42): Stock[] {
  if (cachedUniverse && cachedUniverse.length === count) return cachedUniverse;
  seedRandom(seed);
  const stocks: Stock[] = [];
  const seen = new Set<string>();
  let i = 0;
  let attempts = 0;
  while (stocks.length < count && attempts < count * 3) {
    attempts++;
    const stock = generateStock(i++);
    if (seen.has(stock.symbol)) continue;
    seen.add(stock.symbol);
    stocks.push(stock);
  }
  cachedUniverse = stocks;
  return stocks;
}

/** Generates 252 trading days of OHLCV history ending at the stock's current price. */
export function generateOHLCV(
  endPrice: number,
  days = 252,
  volatility = 0.02,
  avgVolume = 1000000,
  seed?: number,
): OHLCV[] {
  if (seed !== undefined) seedRandom(seed);
  const candles: OHLCV[] = [];
  // Walk backwards from a plausible starting price so the series ends at endPrice.
  let startPrice = endPrice / (1 + normalRandom() * volatility * Math.sqrt(days) * 0.5);
  startPrice = Math.max(startPrice, endPrice * 0.4);

  let currentPrice = startPrice;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days * 1.45); // account for skipped weekends

  let i = 0;
  let daysGenerated = 0;
  while (daysGenerated < days) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    i++;
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    const dailyReturn = normalRandom() * volatility;
    const open = currentPrice;
    const intraday1 = open * (1 + normalRandom() * volatility * 0.5);
    const intraday2 = open * (1 + normalRandom() * volatility * 0.5);
    const close = open * (1 + dailyReturn);
    const high = Math.max(open, close, intraday1, intraday2) * (1 + Math.abs(normalRandom()) * 0.005);
    const low = Math.min(open, close, intraday1, intraday2) * (1 - Math.abs(normalRandom()) * 0.005);

    const volumeMultiplier = 1 + Math.abs(dailyReturn) * 10;
    const volume = Math.round(avgVolume * volumeMultiplier * (0.5 + rand()));

    candles.push({
      time: Math.floor(date.getTime() / 1000),
      open: round2(open),
      high: round2(high),
      low: round2(low),
      close: round2(close),
      volume,
    });

    currentPrice = close;
    daysGenerated++;
  }

  // Nudge the final candle to match the live price exactly, scaling all of
  // open/high/low proportionally so OHLC bounds (high >= max(o,c), low <= min(o,c)) still hold.
  if (candles.length > 0) {
    const last = candles[candles.length - 1];
    const ratio = endPrice / last.close;
    last.open = round2(last.open * ratio);
    last.high = round2(Math.max(last.high * ratio, endPrice, last.open));
    last.low = round2(Math.min(last.low * ratio, endPrice, last.open));
    last.close = round2(endPrice);
  }

  return candles;
}
