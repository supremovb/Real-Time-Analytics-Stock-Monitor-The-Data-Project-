import { createSignal, onCleanup, onMount, type Accessor } from 'solid-js';
import { createStore, produce } from 'solid-js/store';
import type { PricePoint, WSMessage, SnapshotData } from '../types';

const MAX_HISTORY = 300;

function getWsUrl(): string {
  if (import.meta.env.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

interface UseWebSocketOptions {
  paused?: Accessor<boolean>;
}

export function useWebSocket(options?: UseWebSocketOptions) {
  const [connected, setConnected] = createSignal(false);
  const [prices, setPrices] = createStore<Record<string, PricePoint>>({});
  const [history, setHistory] = createStore<Record<string, PricePoint[]>>({});

  let ws: WebSocket | null = null;
  let reconnectTimer: number | undefined;

  function connect() {
    const url = getWsUrl();
    ws = new WebSocket(url);

    ws.onopen = () => {
      setConnected(true);
    };

    ws.onclose = () => {
      setConnected(false);
      reconnectTimer = window.setTimeout(connect, 2000);
    };

    ws.onerror = () => {
      ws?.close();
    };

    ws.onmessage = (event) => {
      try {
        const msg: WSMessage = JSON.parse(event.data);

        if (msg.type === 'snapshot') {
          const snapshot = msg.data as SnapshotData;
          if (snapshot.prices) {
            for (const [sym, point] of Object.entries(snapshot.prices)) {
              setPrices(sym, point);
            }
          }
          if (snapshot.history) {
            for (const [sym, points] of Object.entries(snapshot.history)) {
              setHistory(sym, points);
            }
          }
          return;
        }

        if (options?.paused?.()) {
          return;
        }

        if (msg.type === 'update') {
          const point = msg.data as PricePoint;
          const sym = point.symbol;
          setPrices(sym, point);
          setHistory(
            produce((h: Record<string, PricePoint[]>) => {
              if (!h[sym]) h[sym] = [];
              h[sym].push(point);
              if (h[sym].length > MAX_HISTORY) {
                h[sym] = h[sym].slice(-MAX_HISTORY);
              }
            })
          );
        }
      } catch {
        // Ignore malformed messages
      }
    };
  }

  onMount(() => {
    connect();
  });

  onCleanup(() => {
    if (reconnectTimer !== undefined) clearTimeout(reconnectTimer);
    ws?.close();
  });

  return { connected, prices, history };
}
