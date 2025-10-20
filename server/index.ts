import express from 'express';
import axios from 'axios';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

interface ConvertResult {
  success: boolean;
  rate?: number;
  error?: string;
}

interface CoinGeckoPrice {
  [key: string]: {
    [key: string]: number;
  };
}

const CACHE_DURATION = 30000; // 30 seconds
const cache = new Map<string, { data: CoinGeckoPrice; timestamp: number }>();

async function getCachedPrice(crypto: string, fiat: string): Promise<number | null> {
  const cacheKey = `${crypto}-${fiat}`;
  const now = Date.now();
  const cached = cache.get(cacheKey);

  if (cached && now - cached.timestamp < CACHE_DURATION) {
    return cached.data[crypto][fiat];
  }

  try {
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(crypto)}&vs_currencies=${encodeURIComponent(fiat)}`;
    const response = await axios.get<CoinGeckoPrice>(url, { timeout: 5000 });
    
    cache.set(cacheKey, {
      data: response.data,
      timestamp: now
    });

    return response.data[crypto][fiat];
  } catch (error) {
    console.error('CoinGecko API error:', error);
    return null;
  }
}

// Enhanced route: /convert?crypto=bitcoin&fiat=usd&amount=1
app.get('/convert', async (req, res) => {
  const crypto = String(req.query.crypto || 'bitcoin');
  const fiat = String(req.query.fiat || 'usd');
  const amount = Number(req.query.amount || '1');

  if (!crypto || !fiat || isNaN(amount) || amount <= 0) {
    const resp: ConvertResult = { success: false, error: 'Invalid parameters' };
    return res.status(400).json(resp);
  }

  try {
    const price = await getCachedPrice(crypto, fiat);
    
    if (price === null) {
      const resp: ConvertResult = { success: false, error: 'Rate not available' };
      return res.status(502).json(resp);
    }

    const converted = price * amount;
    const resp: ConvertResult = { success: true, rate: converted };
    return res.json(resp);
  } catch (err: any) {
    const resp: ConvertResult = { success: false, error: err?.message || 'Upstream error' };
    return res.status(500).json(resp);
  }
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`MCP server listening on http://localhost:${port}`);
});
