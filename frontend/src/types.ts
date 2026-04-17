export interface PricePoint {
  symbol: string;
  name: string;
  price: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  change: number;
  changePct: number;
  timestamp: number;
}

export interface WSMessage {
  type: 'snapshot' | 'update';
  symbol?: string;
  data: any;
}

export interface SnapshotData {
  prices: Record<string, PricePoint>;
  history: Record<string, PricePoint[]>;
}
