import { NextResponse } from 'next/server';
import { generateMockStocks } from '@/lib/mockDataGenerator';

export async function GET() {
  const start = performance.now();
  const stocks = generateMockStocks(5000);

  return NextResponse.json({
    success: true,
    data: stocks,
    meta: {
      total: stocks.length,
      page: 1,
      pageSize: stocks.length,
      timestamp: new Date().toISOString(),
      executionTimeMs: Math.round(performance.now() - start),
    },
  });
}
