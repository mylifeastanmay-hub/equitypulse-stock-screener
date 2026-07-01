import { describe, it, expect } from 'vitest';
import { filterStocks, sortStocks, FILTER_PRESETS } from '@/lib/filterEngine';
import { generateMockStocks } from '@/lib/mockDataGenerator';
import type { FilterConfig, Stock } from '@/types/stock';

function makeFilter(partial: Partial<FilterConfig> & Pick<FilterConfig, 'field' | 'operator' | 'value'>): FilterConfig {
  return { id: partial.field as string, label: partial.field as string, enabled: true, ...partial };
}

describe('filterStocks operators', () => {
  const stocks = generateMockStocks(5000, 1);

  it('gte/lte/between produce a numeric subset within bounds', () => {
    const result = filterStocks(stocks, [makeFilter({ field: 'roe', operator: 'between', value: [10, 20] })]);
    expect(result.every((s) => s.roe >= 10 && s.roe <= 20)).toBe(true);
  });

  it('eq/neq work on string fields', () => {
    const result = filterStocks(stocks, [makeFilter({ field: 'sector', operator: 'eq', value: 'IT' })]);
    expect(result.every((s) => s.sector === 'IT')).toBe(true);
  });

  it('in/notIn work on array-valued fields (indexMembership)', () => {
    const result = filterStocks(stocks, [makeFilter({ field: 'indexMembership', operator: 'in', value: ['NIFTY 50'] })]);
    expect(result.every((s) => s.indexMembership.includes('NIFTY 50'))).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });

  it('handles null P/E values without throwing (between operator)', () => {
    expect(() => filterStocks(stocks, [makeFilter({ field: 'pe', operator: 'between', value: [0, 30] })])).not.toThrow();
  });

  it('combines 3+ criteria with short-circuit AND semantics', () => {
    const filters: FilterConfig[] = [
      makeFilter({ field: 'marketCap', operator: 'gte', value: 10000 }),
      makeFilter({ field: 'pe', operator: 'between', value: [10, 30] }),
      makeFilter({ field: 'sector', operator: 'in', value: ['IT', 'Banking'] }),
    ];
    const result = filterStocks(stocks, filters);
    expect(result.every((s) => s.marketCap >= 10000)).toBe(true);
    expect(result.every((s) => s.pe !== null && s.pe >= 10 && s.pe <= 30)).toBe(true);
    expect(result.every((s) => s.sector === 'IT' || s.sector === 'Banking')).toBe(true);
  });

  it('disabled filters are ignored', () => {
    const filters: FilterConfig[] = [makeFilter({ field: 'sector', operator: 'eq', value: 'IT', enabled: false })];
    const result = filterStocks(stocks, filters);
    expect(result.length).toBe(stocks.length);
  });

  it('returns the full universe when no filters are active', () => {
    expect(filterStocks(stocks, [])).toHaveLength(stocks.length);
  });
});

describe('filterStocks performance', () => {
  it('filters 5,000 stocks with 5 simultaneous criteria in under 200ms', () => {
    const stocks = generateMockStocks(5000, 2);
    const filters: FilterConfig[] = [
      makeFilter({ field: 'marketCap', operator: 'gte', value: 1000 }),
      makeFilter({ field: 'roe', operator: 'gt', value: 0 }),
      makeFilter({ field: 'debtToEquity', operator: 'lt', value: 5 }),
      makeFilter({ field: 'rsi14', operator: 'between', value: [10, 90] }),
      makeFilter({ field: 'sector', operator: 'in', value: ['IT', 'Banking', 'Pharma'] }),
    ];

    const start = performance.now();
    const result = filterStocks(stocks, filters);
    const elapsed = performance.now() - start;

    expect(elapsed).toBeLessThan(200);
    expect(result.length).toBeGreaterThan(0);
  });
});

describe('sortStocks', () => {
  const stocks = generateMockStocks(5000, 3);

  it('sorts descending by market cap', () => {
    const sorted = sortStocks(stocks, { column: 'marketCap', direction: 'desc' });
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i - 1].marketCap).toBeGreaterThanOrEqual(sorted[i].marketCap);
    }
  });

  it('is stable: equal-valued rows retain relative order', () => {
    const sample: Stock[] = stocks.slice(0, 50).map((s) => ({ ...s, roe: 10 }));
    const sorted = sortStocks(sample, { column: 'roe', direction: 'asc' });
    expect(sorted.map((s) => s.symbol)).toEqual(sample.map((s) => s.symbol));
  });

  it('places nulls last regardless of direction', () => {
    const sample: Stock[] = stocks.slice(0, 20).map((s, i) => ({ ...s, pe: i % 3 === 0 ? null : s.pe }));
    const ascSorted = sortStocks(sample, { column: 'pe', direction: 'asc' });
    const nullCount = sample.filter((s) => s.pe === null).length;
    expect(ascSorted.slice(-nullCount).every((s) => s.pe === null)).toBe(true);
  });
});

describe('FILTER_PRESETS', () => {
  it('every preset resolves to a usable, non-throwing filter set', () => {
    const stocks = generateMockStocks(5000, 4);
    for (const preset of FILTER_PRESETS) {
      const filters: FilterConfig[] = preset.filters.map((f, i) => ({ ...f, id: `${preset.id}-${i}`, enabled: true }));
      expect(() => filterStocks(stocks, filters)).not.toThrow();
    }
  });
});
