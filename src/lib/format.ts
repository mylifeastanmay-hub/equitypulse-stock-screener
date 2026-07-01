/**
 * Indian numbering conventions: 1,00,000 (1 Lakh) / 1,00,00,000 (1 Crore)
 * as opposed to the Western 100,000 / 10,000,000 grouping.
 */

export function formatIndianNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const negative = value < 0;
  const abs = Math.abs(value);
  const fixed = abs.toFixed(0);

  if (fixed.length <= 3) return (negative ? '-' : '') + fixed;

  const last3 = fixed.slice(-3);
  const rest = fixed.slice(0, -3);
  const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (negative ? '-' : '') + grouped + ',' + last3;
}

/** Stock prices, in rupees with two decimals and the ₹ symbol. */
export function formatINR(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const negative = value < 0;
  const abs = Math.abs(value);
  const [intPart, decPart = '00'] = abs.toFixed(2).split('.');
  const grouped = formatIndianNumber(Number(intPart));
  return `${negative ? '-' : ''}₹${grouped}.${decPart}`;
}

/** Market cap is generated/stored directly in Crore; just format the grouping. */
export function formatCrore(crore: number): string {
  if (!Number.isFinite(crore)) return '—';
  if (crore >= 100000) return `₹${(crore / 100000).toFixed(2)}L Cr`;
  return `₹${formatIndianNumber(Math.round(crore))} Cr`;
}

/** Abbreviate raw share volume using Indian units: K, L (Lakh), Cr (Crore). */
export function formatVolume(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value >= 10000000) return `${(value / 10000000).toFixed(2)}Cr`;
  if (value >= 100000) return `${(value / 100000).toFixed(2)}L`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return String(Math.round(value));
}

export function formatPercent(value: number, withSign = true): string {
  if (!Number.isFinite(value)) return '—';
  const sign = withSign && value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function clsx(...args: Array<string | false | null | undefined>): string {
  return args.filter(Boolean).join(' ');
}
