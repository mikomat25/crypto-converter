import express from 'express';
import axios from 'axios';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Error handling middleware
app.use((err: any, req: any, res: any, next: any) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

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
const predictCache = new Map<string, { data: any; timestamp: number }>();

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

// Price history endpoint: /history?crypto=bitcoin&fiat=usd&days=30
app.get('/history', async (req, res) => {
  const crypto = String(req.query.crypto || 'bitcoin');
  const fiat = String(req.query.fiat || 'usd');
  const days = Number(req.query.days || '30');

  if (!crypto || !fiat || isNaN(days) || days <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid parameters' });
  }

  const cacheKey = `history-${crypto}-${fiat}-${days}`;
  const now = Date.now();
  const cached = cache.get(cacheKey);
  if (cached && now - cached.timestamp < CACHE_DURATION) {
    return res.json({ success: true, data: cached.data });
  }

  try {
    const url = `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(crypto)}/market_chart?vs_currency=${encodeURIComponent(fiat)}&days=${days}&interval=daily`;
    const response = await axios.get(url, { timeout: 10000 });
    cache.set(cacheKey, { data: response.data, timestamp: now });
    return res.json({ success: true, data: response.data });
  } catch (err: any) {
    console.error('CoinGecko history error:', err?.message || err);
    return res.status(500).json({ success: false, error: 'Failed to fetch history' });
  }
});

// Prediction endpoint: /predict?crypto=bitcoin&fiat=usd&months=60&method=loglinear
app.get('/predict', async (req, res) => {
  const crypto = String(req.query.crypto || 'bitcoin');
  const fiat = String(req.query.fiat || 'usd');
  const months = Number(req.query.months || '60');
  const method = String(req.query.method || 'loglinear');

  if (!crypto || !fiat || isNaN(months) || months <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid parameters' });
  }

  const cacheKey = `predict-${crypto}-${fiat}-${months}-${method}`;
  const now = Date.now();
  const cached = predictCache.get(cacheKey);
  if (cached && now - cached.timestamp < CACHE_DURATION) {
    return res.json({ success: true, data: cached.data.predicted, diagnostics: cached.data.diagnostics });
  }

    try {
    // fetch historical data (90 days recommended to have reasonable regression)
    const days = 365; // use 1 year of daily data for better predictions
    const url = `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(crypto)}/market_chart?vs_currency=${encodeURIComponent(fiat)}&days=${days}&interval=daily`;
    const response = await axios.get(url, { timeout: 10000 });
    const prices: Array<[number, number]> = response.data?.prices || [];
    const history = prices.map((p) => ({ timestamp: p[0], price: p[1] }));

    let predicted: Array<{ timestamp: number; price: number; upper?: number; lower?: number }> = [];
    // default diagnostics --- we'll attempt to fill with analyzeHistory when available
    let diagnostics: { method: string; points?: number; slope?: number; intercept?: number; std?: number } = { method, points: history.length };
    try {
      // try to obtain diagnostics from our internal predictor when possible
      try {
        const mod = await import('../lib/predict');
        if (mod && typeof mod.analyzeHistory === 'function') {
          const diag = mod.analyzeHistory(history);
          diagnostics = { ...diag };
        } else {
          diagnostics = { method, points: history.length };
        }
      } catch (diagErr) {
        diagnostics = { method, points: history.length };
      }

      if (method === 'arima') {
        // Try to dynamically import an ARIMA library (several package names exist).
        let arimaModule: any = null;
        try {
          // use runtime dynamic import via Function to avoid static bundler resolution
          // some environments (test runners) try to statically resolve imports; this bypasses that.
          // eslint-disable-next-line no-new-func
          arimaModule = await (new Function('n', 'return import(n);'))('arima');
        } catch (e) {
          try {
            // eslint-disable-next-line no-new-func
            arimaModule = await (new Function('n', 'return import(n);'))('node-arima');
          } catch (e2) {
            arimaModule = null;
          }
        }

        if (arimaModule) {
          try {
            // Prepare series (just prices)
            const series = history.map((h) => h.price);
            // Try common API shapes
            let forecast: number[] = [];
            // arima (npm) usually exports a function/class - try common patterns
            if (typeof arimaModule === 'function') {
              // default export is constructor
              // Example: const model = new (arimaModule as any)(p, d, q).fit(series);
              const ArimaCtor = arimaModule as any;
              const model = new ArimaCtor(2, 1, 2).train(series);
              if (model && typeof model.predict === 'function') {
                forecast = model.predict(months);
              } else if (typeof ArimaCtor.predict === 'function') {
                forecast = ArimaCtor.predict(series, months);
              }
            } else if (arimaModule.default) {
              const ArimaCtor = arimaModule.default as any;
              const model = new ArimaCtor(2, 1, 2).train(series);
              if (model && typeof model.predict === 'function') {
                forecast = model.predict(months);
              }
            } else if (arimaModule.Arima) {
              const ArimaCtor = arimaModule.Arima as any;
              const model = new ArimaCtor(2, 1, 2).train(series);
              if (model && typeof model.predict === 'function') {
                forecast = model.predict(months);
              }
            }

            if (forecast && forecast.length > 0) {
              // map forecast to predicted points, use simple timestamp spacing monthly
              const lastTs = history.length ? history[history.length - 1].timestamp : Date.now();
              const monthMs = 30.44 * 24 * 60 * 60 * 1000;
              predicted = forecast.map((v, i) => ({ timestamp: Math.round(lastTs + monthMs * (i + 1)), price: v }));
              diagnostics = { ...diagnostics, method: 'arima' };
            } else {
              // fallback
              const mod = await import('../lib/predict');
              predicted = mod.predictPrice(history, months);
            }
          } catch (err) {
            console.error('ARIMA prediction failed, falling back:', err);
            const mod = await import('../lib/predict');
            predicted = mod.predictPrice(history, months);
          }
        } else {
          // ARIMA package not available, fallback
          const mod = await import('../lib/predict');
          predicted = mod.predictPrice(history, months);
          diagnostics = { ...diagnostics, method: 'loglinear' };
        }
      } else {
        const mod = await import('../lib/predict');
        const predictPriceFn = mod.predictPrice;
        predicted = predictPriceFn(history, months);
      }
    } catch (err) {
      console.error('Failed to compute prediction:', err);
      predicted = [];
    }

    predictCache.set(cacheKey, { data: { predicted, diagnostics }, timestamp: now });
    return res.json({ success: true, data: predicted, diagnostics });
  } catch (err: any) {
    console.error('Prediction error:', err?.message || err);
    return res.status(500).json({ success: false, error: 'Failed to compute prediction' });
  }
});

export default app;

// start the server unless running in a test environment
if (process.env.NODE_ENV !== 'test') {
  const port = parseInt(process.env.PORT || '4000', 10);
  const host = process.env.HOST || 'localhost';
  
  const server = app.listen(port, host, () => {
    console.log(`MCP server listening on http://${host}:${port}`);
  });

  // Handle server errors
  server.on('error', (error: any) => {
    if (error.syscall !== 'listen') {
      throw error;
    }

    switch (error.code) {
      case 'EACCES':
        console.error(`Port ${port} requires elevated privileges`);
        process.exit(1);
        break;
      case 'EADDRINUSE':
        console.error(`Port ${port} is already in use`);
        process.exit(1);
        break;
      default:
        throw error;
    }
  });

  // Handle graceful shutdown
  process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
      console.log('HTTP server closed');
      process.exit(0);
    });
  });
}
