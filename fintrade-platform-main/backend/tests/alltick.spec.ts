import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import { fetchAllTickPrice, getAllTickMetrics, resetAllTickMetrics } from '../src/services/alltick';

vi.mock('axios');

const mockedAxios = axios as unknown as { get: vi.Mock };

describe('AllTick service error handling', () => {
  beforeEach(() => {
    resetAllTickMetrics();
    mockedAxios.get = vi.fn();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it('surfaces code invalid (ret 600) as an error and increments metric', async () => {
    // Always return a code invalid response so multiple retries (if any) behave consistently
    mockedAxios.get.mockResolvedValue({ data: { ret: 600, msg: 'code invalid' } });

    // Use a symbol that has an AllTick mapping (XAU/USD -> XAUUSD)
    await expect(fetchAllTickPrice('XAU/USD', 'Commodities')).rejects.toThrow('AllTick code invalid');

    const metrics = getAllTickMetrics();
    expect(metrics.codeInvalidCount).toBeGreaterThanOrEqual(1);
  });

  it('retries on 429 and increments rateLimitHits metric', async () => {
    // First call rejects with 429, second call resolves with price
    const err429: any = new Error('429');
    err429.response = { status: 429, headers: { 'retry-after': '0' }, data: { error_msg: 'Too many requests' } };

    mockedAxios.get.mockRejectedValueOnce(err429);
    mockedAxios.get.mockResolvedValueOnce({ data: { price: 1.2345 } });

    const price = await fetchAllTickPrice('EUR/USD', 'Forex');
    expect(price).toBeCloseTo(1.2345, 6);

    const metrics = getAllTickMetrics();
    expect(metrics.rateLimitHits).toBeGreaterThanOrEqual(1);
  });

  it('rotates host on 404 and increments hostRotations metric', async () => {
    const err404: any = new Error('404');
    err404.response = { status: 404, data: { error_msg: '404 Route Not Found' } };

    // Simulate 404 first, then success
    mockedAxios.get.mockRejectedValueOnce(err404);
    mockedAxios.get.mockResolvedValueOnce({ data: { price: 9.8765 } });

    const price = await fetchAllTickPrice('EUR/USD', 'Forex');
    expect(price).toBeCloseTo(9.8765, 6);

    const metrics = getAllTickMetrics();
    expect(metrics.hostRotations).toBeGreaterThanOrEqual(1);
  });
});