'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useStockStore } from '@/stores/stockStore';
import type { PriceUpdate } from '@/types/stock';

const RECONNECT_DELAYS = [1000, 2000, 4000, 8000, 16000];
const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001';

export function useRealtimeUpdates() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttempt = useRef(0);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafId = useRef<number | null>(null);
  const pendingUpdates = useRef<Map<string, PriceUpdate>>(new Map());
  const closedByUs = useRef(false);

  const batchUpdate = useStockStore((s) => s.batchUpdatePrices);
  const setConnectionStatus = useStockStore((s) => s.setConnectionStatus);

  const flush = useCallback(() => {
    if (pendingUpdates.current.size > 0) {
      batchUpdate(pendingUpdates.current);
      pendingUpdates.current = new Map();
    }
    rafId.current = null;
  }, [batchUpdate]);

  const connect = useCallback(() => {
    setConnectionStatus(reconnectAttempt.current === 0 ? 'connecting' : 'reconnecting');

    let socket: WebSocket;
    try {
      socket = new WebSocket(WS_URL);
    } catch {
      scheduleReconnect();
      return;
    }

    socket.onopen = () => {
      reconnectAttempt.current = 0;
      setConnectionStatus('connected');
    };

    socket.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data as string) as { type: string; data: PriceUpdate[] };
        if (parsed.type !== 'price-batch') return;
        for (const update of parsed.data) {
          pendingUpdates.current.set(update.symbol, update);
        }
        if (!rafId.current) {
          rafId.current = requestAnimationFrame(flush);
        }
      } catch {
        // ignore malformed frame
      }
    };

    socket.onclose = () => {
      if (closedByUs.current) return;
      setConnectionStatus('disconnected');
      scheduleReconnect();
    };

    socket.onerror = () => {
      socket.close();
    };

    wsRef.current = socket;
  }, [flush, setConnectionStatus]);

  function scheduleReconnect() {
    const delay = RECONNECT_DELAYS[Math.min(reconnectAttempt.current, RECONNECT_DELAYS.length - 1)];
    reconnectAttempt.current++;
    reconnectTimer.current = setTimeout(connect, delay);
  }

  useEffect(() => {
    closedByUs.current = false;
    connect();
    return () => {
      closedByUs.current = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (rafId.current) cancelAnimationFrame(rafId.current);
      wsRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
