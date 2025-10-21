import request from 'supertest';
import nock from 'nock';
import app from '../server/index';

// mock CoinGecko market_chart response with simple linear-up prices
const now = Date.now();
const oneDay = 24 * 60 * 60 * 1000;
const mockPrices = [] as Array<[number, number]>;
for (let i = 0; i < 365; i++) {
  mockPrices.push([now - (364 - i) * oneDay, 100 + i * 0.5]);
}

describe('GET /predict', () => {
  beforeEach(() => {
    nock.cleanAll();
  });

  it('returns prediction and diagnostics for loglinear', async () => {
    nock('https://api.coingecko.com')
      .get(/market_chart/)
      .reply(200, { prices: mockPrices });

    const res = await request(app).get('/predict?crypto=bitcoin&fiat=usd&months=12&method=loglinear');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.diagnostics).toBeDefined();
    expect(res.body.diagnostics.method).toBe('loglinear');
    expect(res.body.diagnostics.points).toBe(365);
  });
});
