import axios from 'axios';

export interface HistoryPoint {
  timestamp: number;
  price: number;
}

export async function getPriceHistory(crypto: string, fiat: string, days: number = 30): Promise<HistoryPoint[]> {
  const url = `http://localhost:4000/history?crypto=${encodeURIComponent(crypto)}&fiat=${encodeURIComponent(fiat)}&days=${days}`;
  const res = await axios.get(url, { timeout: 10000 });
  if (!res.data || !res.data.success) return [];

  const prices: Array<[number, number]> = res.data.data?.prices || [];
  return prices.map((p) => ({ timestamp: p[0], price: p[1] }));
}
