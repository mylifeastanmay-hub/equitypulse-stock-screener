import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#F8FAFC',
          surface: '#FFFFFF',
          raised: '#F1F5F9',
          inset: '#F8FAFC',
        },
        border: {
          DEFAULT: '#E2E8F0',
          subtle: '#F1F5F9',
        },
        ink: {
          DEFAULT: '#0F172A',
          muted: '#475569',
          faint: '#94A3B8',
        },
        accent: {
          DEFAULT: '#4F46E5',
          dim: '#C7D2FE',
          bright: '#6366F1',
          50: '#EEF2F6',
        },
        positive: { DEFAULT: '#10B981', light: '#ECFDF5', dark: '#047857' },
        negative: { DEFAULT: '#EF4444', light: '#FEF2F2', dark: '#B91C1C' },
        warning: { DEFAULT: '#F59E0B', light: '#FEF3C7' },
        chart: {
          sma20: '#4F46E5',
          sma50: '#F59E0B',
          sma200: '#3FA9F5',
          ema12: '#10B981',
          ema26: '#EF4444',
          bollinger: '#4F46E5',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'monospace'],
      },
      animation: {
        'flash-up': 'flashUp 600ms ease-out',
        'flash-down': 'flashDown 600ms ease-out',
        ticker: 'ticker 60s linear infinite',
      },
      keyframes: {
        flashUp: {
          '0%': { backgroundColor: 'rgba(31,209,140,0.35)' },
          '100%': { backgroundColor: 'transparent' },
        },
        flashDown: {
          '0%': { backgroundColor: 'rgba(255,92,114,0.35)' },
          '100%': { backgroundColor: 'transparent' },
        },
        ticker: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
    },
  },
  plugins: [],
};
export default config;
