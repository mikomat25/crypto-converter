import { describe, it, expect } from 'vitest';
import { predictPrice } from '../lib/predict';

describe('predictPrice', () => {
  it('returns predictions for reasonable history', () => {
    const base = Date.now() - 1000 * 60 * 60 * 24 * 30; // 30 days ago
    const history = [];
    for (let i = 0; i < 30; i++) {
      history.push({ timestamp: base + i * 24 * 60 * 60 * 1000, price: 100 + i });
    }
    const preds = predictPrice(history, 12);
    expect(preds.length).toBe(12);
    expect(preds[0]).toHaveProperty('timestamp');
    expect(preds[0]).toHaveProperty('price');
  });
});
