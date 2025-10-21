import { describe, it, expect, vi } from 'vitest';
import axios from 'axios';
import { getPriceHistory } from '../lib/history';

vi.mock('axios');

describe('getPriceHistory', () => {
  it('returns formatted history points', async () => {
    (axios.get as any).mockResolvedValue({ data: { success: true, data: { prices: [[1609459200000, 29000], [1609545600000, 29500]] } } });
    const result = await getPriceHistory('bitcoin', 'usd', 2);
    expect(result.length).toBe(2);
    expect(result[0]).toHaveProperty('timestamp');
    expect(result[0]).toHaveProperty('price');
  });
});
