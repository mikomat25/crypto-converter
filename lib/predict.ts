export interface PredictedPoint {
  timestamp: number;
  price: number;
  upper?: number;
  lower?: number;
}

// Predict future prices for `months` months using a log-linear regression on historical prices.
// history: Array of { timestamp, price } where timestamp is milliseconds
export function predictPrice(history: Array<{ timestamp: number; price: number }>, months = 60): PredictedPoint[] {
  if (!history || history.length < 3) return [];

  // use days since first point as independent variable
  const t0 = history[0].timestamp;
  const xs = history.map((p) => (p.timestamp - t0) / (1000 * 60 * 60 * 24)); // days
  const ys = history.map((p) => Math.log(Math.max(p.price, 1e-8)));

  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) * (xs[i] - meanX);
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = meanY - slope * meanX;

  // residual std deviation
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const pred = intercept + slope * xs[i];
    const resid = ys[i] - pred;
    ss += resid * resid;
  }
  const variance = n > 1 ? ss / (n - 1) : 0;
  const std = Math.sqrt(Math.max(0, variance));

  // produce monthly future timestamps (approx 30.44 days per month)
  const monthDays = 30.44;
  const lastX = xs[xs.length - 1];
  const results: PredictedPoint[] = [];
  for (let m = 1; m <= months; m++) {
    const futureX = lastX + monthDays * m;
    const yPred = intercept + slope * futureX;
    const price = Math.exp(yPred);
    const upper = Math.exp(yPred + 1.96 * std);
    const lower = Math.exp(yPred - 1.96 * std);
    const timestamp = Math.round(t0 + futureX * 24 * 60 * 60 * 1000);
    results.push({ timestamp, price, upper, lower });
  }

  return results;
}

export interface PredictDiagnostics {
  method: string;
  slope?: number;
  intercept?: number;
  std?: number;
  points: number;
}

// Analyze history and return simple diagnostics used by log-linear prediction
export function analyzeHistory(history: Array<{ timestamp: number; price: number }>): PredictDiagnostics {
  if (!history || history.length < 2) return { method: 'loglinear', points: history.length };
  const t0 = history[0].timestamp;
  const xs = history.map((p) => (p.timestamp - t0) / (1000 * 60 * 60 * 24));
  const ys = history.map((p) => Math.log(Math.max(p.price, 1e-8)));
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) * (xs[i] - meanX);
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = meanY - slope * meanX;
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const pred = intercept + slope * xs[i];
    const resid = ys[i] - pred;
    ss += resid * resid;
  }
  const variance = n > 1 ? ss / (n - 1) : 0;
  const std = Math.sqrt(Math.max(0, variance));
  return { method: 'loglinear', slope, intercept, std, points: n };
}
