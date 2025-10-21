import { describe, it, expect, vi } from 'vitest';
import axios from 'axios';
import { convertCurrency } from '../lib/api';

vi.mock('axios');

describe('convertCurrency', () => {
  it('returns conversion data', async () => {
    (axios.get as any).mockResolvedValue({ data: { success: true, rate: 123.45 } });
    const res = await convertCurrency('bitcoin', 'usd', 1);
    expect(res.success).toBe(true);
    expect(res.rate).toBe(123.45);
  });
});
