import { WebSocketServer, WebSocket } from 'ws';
import { generateMockStocks } from '../lib/mockDataGenerator';
import { simulateSectorTick, type SimStock } from '../lib/priceSimulator';
import type { PriceUpdate } from '../types/stock';

const PORT = Number(process.env.WS_PORT ?? 3001);
const TICK_INTERVAL_MS = 1800;

const universe = generateMockStocks(5000);

const simState: SimStock[] = universe.map((s) => ({
  symbol: s.symbol,
  sector: s.sector,
  lastPrice: s.lastPrice,
  previousClose: s.previousClose,
  dayOpen: s.dayOpen,
  dayHigh: s.dayHigh,
  dayLow: s.dayLow,
  volume: s.volume,
  avgVolume20D: s.avgVolume20D,
  volatility: Math.min(0.05, Math.max(0.008, 0.01 + s.beta * 0.012)),
}));

const wss = new WebSocketServer({ port: PORT });

console.log(`[ws-server] listening on ws://localhost:${PORT} (${simState.length} symbols)`);

wss.on('connection', (socket: WebSocket) => {
  console.log('[ws-server] client connected. total clients:', wss.clients.size);

  socket.on('close', () => {
    console.log('[ws-server] client disconnected. total clients:', wss.clients.size);
  });
});

setInterval(() => {
  if (wss.clients.size === 0) return;

  // Tick a random subset each interval (mirrors real exchanges: not every
  // instrument trades every tick) to keep payloads small and realistic.
  const tickCount = Math.min(simState.length, 150 + Math.floor(Math.random() * 150));
  const indices = new Set<number>();
  while (indices.size < tickCount) {
    indices.add(Math.floor(Math.random() * simState.length));
  }
  const subset = Array.from(indices).map((i) => simState[i]);
  const updates = simulateSectorTick(subset, 0.6);

  const payload: PriceUpdate[] = [];
  for (const [symbol, updated] of updates) {
    const idx = simState.findIndex((s) => s.symbol === symbol);
    if (idx >= 0) simState[idx] = updated;
    payload.push({
      symbol: updated.symbol,
      lastPrice: updated.lastPrice,
      previousClose: updated.previousClose,
      changePercent: Math.round(((updated.lastPrice - updated.previousClose) / updated.previousClose) * 10000) / 100,
      changeAbsolute: Math.round((updated.lastPrice - updated.previousClose) * 100) / 100,
      volume: updated.volume,
      dayHigh: updated.dayHigh,
      dayLow: updated.dayLow,
      ts: Date.now(),
    });
  }

  const message = JSON.stringify({ type: 'price-batch', data: payload });
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) client.send(message);
  }
}, TICK_INTERVAL_MS);
