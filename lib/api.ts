import axios from 'axios';

export interface Cryptocurrency {
  id: string;
  symbol: string;
  name: string;
  market_cap_rank?: number;
}

export interface ConvertResponse {
  success: boolean;
  rate?: number;
  error?: string;
}

const SUPPORTED_FIATS = [
  { value: 'usd', label: 'US Dollar (USD)' },
  { value: 'eur', label: 'Euro (EUR)' },
  { value: 'gbp', label: 'British Pound (GBP)' },
  { value: 'jpy', label: 'Japanese Yen (JPY)' },
  { value: 'chf', label: 'Swiss Franc (CHF)' },
  { value: 'aud', label: 'Australian Dollar (AUD)' },
  { value: 'cad', label: 'Canadian Dollar (CAD)' },
  { value: 'cny', label: 'Chinese Yuan (CNY)' },
  { value: 'inr', label: 'Indian Rupee (INR)' },
  { value: 'krw', label: 'South Korean Won (KRW)' }
];

export function getSupportedFiats() {
  return SUPPORTED_FIATS;
}

export async function getTopCryptos(limit: number = 50): Promise<Array<{ value: string; label: string }>> {
  try {
    const response = await axios.get('https://api.coingecko.com/api/v3/coins/markets', {
      params: {
        vs_currency: 'usd',
        order: 'market_cap_desc',
        per_page: limit,
        page: 1,
        sparkline: false
      },
      timeout: 5000
    });

    return response.data.map((coin: any) => ({
      value: coin.id,
      label: `${coin.name} (${coin.symbol.toUpperCase()})`
    }));
  } catch (error) {
    console.error('Error fetching cryptocurrencies:', error);
    return [];
  }
}

export async function convertCurrency(crypto: string, fiat: string, amount: number): Promise<ConvertResponse> {
  const url = `http://localhost:4000/convert?crypto=${encodeURIComponent(crypto)}&fiat=${encodeURIComponent(fiat)}&amount=${amount}`;
  const res = await axios.get(url, { timeout: 5000 });
  return res.data as ConvertResponse;
}
