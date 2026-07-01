import { NextResponse } from 'next/server';
import { generateMockStocks, generateOHLCV } from '@/lib/mockDataGenerator';

export async function GET(_request: Request, { params }: { params: { symbol: string } }) {
  const start = performance.now();
  const universe = generateMockStocks(5000);
  const stock = universe.find((s) => s.symbol === params.symbol);

  if (!stock) {
    return NextResponse.json(
      {
        success: false,
        data: null,
        meta: { total: 0, page: 1, pageSize: 0, timestamp: new Date().toISOString(), executionTimeMs: 0 },
        error: { code: 'NOT_FOUND', message: `Symbol ${params.symbol} not found` },
      },
      { status: 404 },
    );
  }

  // Seed by symbol so the same stock always returns the same history (cache-stable).
  const seed = stock.symbol.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const volatility = Math.min(0.05, Math.max(0.01, stock.beta * 0.015));
  const candles = generateOHLCV(stock.lastPrice, 252, volatility, stock.avgVolume20D, seed);

  return NextResponse.json({
    success: true,
    data: candles,
    meta: {
      total: candles.length,
      page: 1,
      pageSize: candles.length,
      timestamp: new Date().toISOString(),
      executionTimeMs: Math.round(performance.now() - start),
    },
  });
}
