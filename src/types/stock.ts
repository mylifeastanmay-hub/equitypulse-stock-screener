export type Sector =
  | 'Banking'
  | 'IT'
  | 'Pharma'
  | 'FMCG'
  | 'Auto'
  | 'Metal'
  | 'Energy'
  | 'Realty'
  | 'Telecom'
  | 'Infrastructure'
  | 'Media'
  | 'Chemicals'
  | 'Others';

export type MarketCapCategory = 'Large Cap' | 'Mid Cap' | 'Small Cap' | 'Micro Cap';

export type MacdSignal = 'Bullish' | 'Bearish' | 'Neutral';
export type BollingerPosition = 'Above' | 'Within' | 'Below';
export type VolumeVsAvg = 'Below' | 'Above' | '2x' | '3x';

export interface Stock {
  symbol: string;
  companyName: string;
  sector: Sector;
  industry: string;
  marketCapCategory: MarketCapCategory;
  indexMembership: string[];

  // Price data
  lastPrice: number;
  previousClose: number;
  dayOpen: number;
  dayHigh: number;
  dayLow: number;
  changePercent: number;
  changeAbsolute: number;
  volume: number;
  avgVolume20D: number;
  week52High: number;
  week52Low: number;

  // Fundamentals
  marketCap: number; // in INR Crore
  pe: number | null;
  pb: number;
  dividendYield: number;
  eps: number;
  roe: number;
  roce: number;
  debtToEquity: number;
  currentRatio: number;
  promoterHolding: number;
  revenueGrowthYoY: number;
  profitGrowthYoY: number;
  beta: number;

  // Technical
  rsi14: number;
  sma50: number;
  sma200: number;
  atr: number;
  macdSignal: MacdSignal;
  bollingerPosition: BollingerPosition;
  volumeVsAvg: VolumeVsAvg;

  // Real-time
  updatedAt?: number;
}

export interface OHLCV {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type FilterOperator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'between'
  | 'in'
  | 'notIn';

export type FilterValue = number | string | boolean | number[] | string[];

export interface FilterConfig {
  id: string;
  label: string;
  field: keyof Stock;
  operator: FilterOperator;
  value: FilterValue;
  enabled: boolean;
}

export interface FilterPreset {
  id: string;
  name: string;
  description: string;
  filters: Omit<FilterConfig, 'id' | 'enabled'>[];
}

export interface SortConfig {
  column: keyof Stock;
  direction: 'asc' | 'desc';
}

export interface PriceUpdate {
  symbol: string;
  lastPrice: number;
  previousClose: number;
  changePercent: number;
  changeAbsolute: number;
  volume: number;
  dayHigh: number;
  dayLow: number;
  ts: number;
}

export interface IndicatorPoint {
  time: number;
  value: number;
}

export interface VolumeProfileBucket {
  priceLow: number;
  priceHigh: number;
  volume: number;
}
