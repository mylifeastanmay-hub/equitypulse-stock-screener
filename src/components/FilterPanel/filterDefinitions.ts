import type { Stock } from '@/types/stock';

export type FilterControlType = 'range' | 'multiselect' | 'select' | 'boolean';

export interface FilterDefinition {
  id: string;
  label: string;
  field: keyof Stock;
  category: 'Fundamentals' | 'Market Data' | 'Classification' | 'Technical' | 'Custom';
  type: FilterControlType;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
}

export const FILTER_DEFINITIONS: FilterDefinition[] = [
  // Fundamentals
  { id: 'marketCap', label: 'Market Capitalisation (Cr)', field: 'marketCap', category: 'Fundamentals', type: 'range', min: 0, max: 2000000, step: 1000 },
  { id: 'pe', label: 'P/E Ratio', field: 'pe', category: 'Fundamentals', type: 'range', min: -100, max: 500, step: 1 },
  { id: 'pb', label: 'P/B Ratio', field: 'pb', category: 'Fundamentals', type: 'range', min: 0, max: 100, step: 0.5 },
  { id: 'dividendYield', label: 'Dividend Yield (%)', field: 'dividendYield', category: 'Fundamentals', type: 'range', min: 0, max: 25, step: 0.1 },
  { id: 'eps', label: 'EPS', field: 'eps', category: 'Fundamentals', type: 'range', min: -500, max: 5000, step: 1 },
  { id: 'roe', label: 'ROE (%)', field: 'roe', category: 'Fundamentals', type: 'range', min: -100, max: 200, step: 1 },
  { id: 'roce', label: 'ROCE (%)', field: 'roce', category: 'Fundamentals', type: 'range', min: -100, max: 200, step: 1 },
  { id: 'debtToEquity', label: 'Debt-to-Equity', field: 'debtToEquity', category: 'Fundamentals', type: 'range', min: 0, max: 15, step: 0.1 },
  { id: 'currentRatio', label: 'Current Ratio', field: 'currentRatio', category: 'Fundamentals', type: 'range', min: 0, max: 20, step: 0.1 },
  { id: 'promoterHolding', label: 'Promoter Holding (%)', field: 'promoterHolding', category: 'Fundamentals', type: 'range', min: 0, max: 100, step: 1 },
  { id: 'revenueGrowthYoY', label: 'Revenue Growth YoY (%)', field: 'revenueGrowthYoY', category: 'Fundamentals', type: 'range', min: -100, max: 500, step: 1 },
  { id: 'profitGrowthYoY', label: 'Profit Growth YoY (%)', field: 'profitGrowthYoY', category: 'Fundamentals', type: 'range', min: -100, max: 1000, step: 1 },

  // Market Data
  { id: 'lastPrice', label: 'Last Traded Price', field: 'lastPrice', category: 'Market Data', type: 'range', min: 0, max: 500000, step: 10 },
  { id: 'changePercent', label: 'Day Change (%)', field: 'changePercent', category: 'Market Data', type: 'range', min: -20, max: 20, step: 0.5 },
  { id: 'avgVolume20D', label: 'Average Volume (20D)', field: 'avgVolume20D', category: 'Market Data', type: 'range', min: 0, max: 100000000, step: 10000 },
  { id: 'beta', label: 'Beta', field: 'beta', category: 'Market Data', type: 'range', min: -2, max: 5, step: 0.05 },
  {
    id: 'volumeVsAvg',
    label: 'Volume vs 20D Average',
    field: 'volumeVsAvg',
    category: 'Market Data',
    type: 'select',
    options: ['Below', 'Above', '2x', '3x'],
  },

  // Classification
  {
    id: 'sector',
    label: 'Sector',
    field: 'sector',
    category: 'Classification',
    type: 'multiselect',
    options: ['Banking', 'IT', 'Pharma', 'FMCG', 'Auto', 'Metal', 'Energy', 'Realty', 'Telecom', 'Infrastructure', 'Media', 'Chemicals', 'Others'],
  },
  {
    id: 'marketCapCategory',
    label: 'Market Cap Category',
    field: 'marketCapCategory',
    category: 'Classification',
    type: 'multiselect',
    options: ['Large Cap', 'Mid Cap', 'Small Cap', 'Micro Cap'],
  },
  {
    id: 'indexMembership',
    label: 'Index Membership',
    field: 'indexMembership',
    category: 'Classification',
    type: 'multiselect',
    options: ['NIFTY 50', 'NIFTY Next 50', 'NIFTY Midcap 100', 'NIFTY Smallcap 250', 'BSE Sensex'],
  },

  // Technical
  { id: 'rsi14', label: 'RSI (14)', field: 'rsi14', category: 'Technical', type: 'range', min: 0, max: 100, step: 1 },
  { id: 'macdSignal', label: 'MACD Signal', field: 'macdSignal', category: 'Technical', type: 'select', options: ['Bullish', 'Bearish', 'Neutral'] },
  { id: 'sma50Pos', label: 'Bollinger Band Position', field: 'bollingerPosition', category: 'Technical', type: 'select', options: ['Above', 'Within', 'Below'] },
  { id: 'atr', label: 'Average True Range', field: 'atr', category: 'Technical', type: 'range', min: 0, max: 500, step: 1 },

  // Custom
  { id: 'watchlistOnly', label: 'Watchlist Only', field: 'symbol', category: 'Custom', type: 'boolean' },
];

export const CATEGORIES: FilterDefinition['category'][] = ['Fundamentals', 'Market Data', 'Classification', 'Technical', 'Custom'];
