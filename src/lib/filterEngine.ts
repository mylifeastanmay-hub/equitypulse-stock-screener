import type { FilterConfig, FilterPreset, SortConfig, Stock } from '@/types/stock';

type Predicate = (stock: Stock) => boolean;

// Range-type fields are considered more selective and are evaluated first.
const NUMERIC_FIELDS = new Set<keyof Stock>([
  'marketCap',
  'pe',
  'pb',
  'dividendYield',
  'eps',
  'roe',
  'roce',
  'debtToEquity',
  'currentRatio',
  'promoterHolding',
  'revenueGrowthYoY',
  'profitGrowthYoY',
  'lastPrice',
  'avgVolume20D',
  'beta',
  'changePercent',
  'rsi14',
  'atr',
]);

function buildPredicate(filter: FilterConfig): Predicate {
  const { field, operator, value } = filter;

  switch (operator) {
    case 'eq':
      return (s) => s[field] === value;
    case 'neq':
      return (s) => s[field] !== value;
    case 'gt':
      return (s) => (s[field] as number) > (value as number);
    case 'gte':
      return (s) => (s[field] as number) >= (value as number);
    case 'lt':
      return (s) => (s[field] as number) < (value as number);
    case 'lte':
      return (s) => (s[field] as number) <= (value as number);
    case 'between': {
      const [min, max] = value as number[];
      return (s) => {
        const v = s[field] as number | null;
        if (v === null || v === undefined) return false;
        return v >= min && v <= max;
      };
    }
    case 'in': {
      const set = new Set(value as (string | number)[]);
      return (s) => {
        const v = s[field];
        if (Array.isArray(v)) return v.some((item) => set.has(item));
        return set.has(v as string | number);
      };
    }
    case 'notIn': {
      const set = new Set(value as (string | number)[]);
      return (s) => !set.has(s[field] as string | number);
    }
    default:
      return () => true;
  }
}

/**
 * Filter execution pipeline (spec A6.2): parse -> optimise (selectivity reorder)
 * -> execute with short-circuit AND -> sort -> (pagination handled by virtual scroll).
 */
export function filterStocks(stocks: Stock[], filters: FilterConfig[], sort?: SortConfig): Stock[] {
  const active = filters.filter((f) => f.enabled);
  if (active.length === 0) {
    return sort ? sortStocks(stocks, sort) : stocks;
  }

  // Optimise: numeric range predicates first (cheaper + more selective).
  const ordered = [...active].sort((a, b) => {
    const aSelective = NUMERIC_FIELDS.has(a.field) ? 0 : 1;
    const bSelective = NUMERIC_FIELDS.has(b.field) ? 0 : 1;
    return aSelective - bSelective;
  });
  const predicates = ordered.map(buildPredicate);

  const result: Stock[] = [];
  for (const stock of stocks) {
    let pass = true;
    for (const predicate of predicates) {
      if (!predicate(stock)) {
        pass = false;
        break; // short-circuit
      }
    }
    if (pass) result.push(stock);
  }

  return sort ? sortStocks(result, sort) : result;
}

/** Stable sort (Array.prototype.sort is stable per spec since ES2019). */
export function sortStocks(stocks: Stock[], sort: SortConfig): Stock[] {
  const { column, direction } = sort;
  const dir = direction === 'asc' ? 1 : -1;
  return [...stocks].sort((a, b) => {
    const av = a[column];
    const bv = b[column];
    if (av === bv) return 0;
    if (av === null || av === undefined) return 1;
    if (bv === null || bv === undefined) return -1;
    if (typeof av === 'string' && typeof bv === 'string') return av.localeCompare(bv) * dir;
    return ((av as number) > (bv as number) ? 1 : -1) * dir;
  });
}

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: 'value-stocks',
    name: 'Value Stocks',
    description: 'P/E < 15, ROE > 15%, D/E < 0.5, Dividend Yield > 2%',
    filters: [
      { label: 'P/E', field: 'pe', operator: 'lt', value: 15 },
      { label: 'ROE', field: 'roe', operator: 'gt', value: 15 },
      { label: 'Debt/Equity', field: 'debtToEquity', operator: 'lt', value: 0.5 },
      { label: 'Dividend Yield', field: 'dividendYield', operator: 'gt', value: 2 },
    ],
  },
  {
    id: 'growth-momentum',
    name: 'Growth Momentum',
    description: 'Revenue & Profit Growth > 20%, RSI 40-70',
    filters: [
      { label: 'Revenue Growth', field: 'revenueGrowthYoY', operator: 'gt', value: 20 },
      { label: 'Profit Growth', field: 'profitGrowthYoY', operator: 'gt', value: 20 },
      { label: 'RSI', field: 'rsi14', operator: 'between', value: [40, 70] },
    ],
  },
  {
    id: 'large-cap-quality',
    name: 'Large Cap Quality',
    description: 'Market Cap > 20,000 Cr, ROCE > 15%, Promoter Holding > 50%',
    filters: [
      { label: 'Market Cap', field: 'marketCap', operator: 'gt', value: 20000 },
      { label: 'ROCE', field: 'roce', operator: 'gt', value: 15 },
      { label: 'Promoter Holding', field: 'promoterHolding', operator: 'gt', value: 50 },
    ],
  },
  {
    id: 'technical-breakout',
    name: 'Technical Breakout',
    description: 'RSI 50-70, Volume 2x average, within Bollinger Bands',
    filters: [
      { label: 'RSI', field: 'rsi14', operator: 'between', value: [50, 70] },
      { label: 'Volume vs Avg', field: 'volumeVsAvg', operator: 'in', value: ['2x', '3x'] },
      { label: 'Bollinger Position', field: 'bollingerPosition', operator: 'eq', value: 'Within' },
    ],
  },
];
