export interface SimStock {
  symbol: string;
  sector: string;
  lastPrice: number;
  previousClose: number;
  dayOpen: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  avgVolume20D: number;
  volatility: number;
}

function gaussianRandom(): number {
  const u1 = Math.max(Math.random(), 1e-9);
  const u2 = Math.random();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Geometric Brownian motion step: dS = mu*S*dt + sigma*S*dW
 * dt is expressed as a fraction of a trading day to keep simulated ticks small.
 */
export function simulateNextPrice(currentPrice: number, volatility = 0.02, drift = 0.0001, dt = 1 / 2520): number {
  const randomShock = Math.sqrt(dt) * gaussianRandom();
  const priceChange = drift * dt + volatility * randomShock;
  return Math.max(currentPrice * (1 + priceChange), 0.05);
}

/** Returns market-hours volatility multiplier: higher near open/close, lower midday (IST). */
export function sessionVolatilityMultiplier(date = new Date()): number {
  const hour = date.getUTCHours() + 5.5; // crude IST offset
  const mins = (hour % 24) * 60;
  const openMins = 9 * 60 + 15;
  const closeMins = 15 * 60 + 30;
  if (mins < openMins || mins > closeMins) return 0.4; // outside session: quieter
  const distFromOpen = Math.abs(mins - openMins);
  const distFromClose = Math.abs(closeMins - mins);
  const edge = Math.min(distFromOpen, distFromClose);
  return edge < 30 ? 1.8 : edge < 60 ? 1.3 : 1.0;
}

/**
 * Applies one correlated tick across a batch of stocks: stocks sharing a sector
 * move with a shared "sector shock" blended with their own idiosyncratic shock.
 */
export function simulateSectorTick(stocks: SimStock[], sectorCorrelation = 0.6): Map<string, SimStock> {
  const sectorShocks = new Map<string, number>();
  const updates = new Map<string, SimStock>();
  const sessionMult = sessionVolatilityMultiplier();

  for (const stock of stocks) {
    if (!sectorShocks.has(stock.sector)) {
      sectorShocks.set(stock.sector, gaussianRandom());
    }
    const sectorShock = sectorShocks.get(stock.sector)!;
    const idiosyncratic = gaussianRandom();
    const combinedShock = sectorCorrelation * sectorShock + Math.sqrt(1 - sectorCorrelation ** 2) * idiosyncratic;

    const dt = 1 / 2520;
    const vol = stock.volatility * sessionMult;
    const priceChange = 0.0001 * dt + vol * Math.sqrt(dt) * combinedShock;
    const newPrice = Math.max(stock.lastPrice * (1 + priceChange), 0.05);

    const newVolume = stock.volume + Math.round(stock.avgVolume20D * 0.0005 * (1 + Math.abs(combinedShock)));

    updates.set(stock.symbol, {
      ...stock,
      lastPrice: round2(newPrice),
      dayHigh: round2(Math.max(stock.dayHigh, newPrice)),
      dayLow: round2(Math.min(stock.dayLow, newPrice)),
      volume: newVolume,
    });
  }

  return updates;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
