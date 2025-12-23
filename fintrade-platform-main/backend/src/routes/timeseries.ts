import { Router } from 'express';
import type { Request, Response } from 'express';
import { MarketCandle, DataCache } from '../models/MarketData';
import { TIMEFRAME_CONFIGS } from '../services/timeSeriesService';
import { timeSeriesScheduler } from '../services/timeSeriesScheduler';

const router = Router();

/**
 * Map timeframe name to interval
 */
function getIntervalForTimeframe(timeframe: string): string | null {
  const config = TIMEFRAME_CONFIGS.find(c => c.name === timeframe);
  return config ? config.interval : null;
}

/**
 * GET /api/timeseries/:symbol/:timeframe
 * Get time series data for a symbol and timeframe
 */
router.get('/:symbol/:timeframe', async (req: Request, res: Response) => {
  try {
    const { symbol, timeframe } = req.params;
    const interval = getIntervalForTimeframe(timeframe);

    if (!interval) {
      return res.status(400).json({
        error: 'Invalid timeframe',
        message: `Timeframe must be one of: ${TIMEFRAME_CONFIGS.map(c => c.name).join(', ')}`,
      });
    }

    // Get candles from database
    const candles = await MarketCandle.find({
      symbol,
      interval,
    })
      .sort({ time: 1 }) // Ascending order (oldest first)
      .lean();

    if (candles.length === 0) {
      return res.status(404).json({
        error: 'No data found',
        message: `No time series data found for ${symbol} ${timeframe}`,
      });
    }

    // Format response
    const formattedCandles = candles.map((candle) => ({
      datetime: new Date(candle.time).toISOString(),
      open: candle.open.toString(),
      high: candle.high.toString(),
      low: candle.low.toString(),
      close: candle.close.toString(),
      volume: candle.volume?.toString(),
    }));

    // Get cache metadata
    const cache = await DataCache.findOne({ symbol, interval }).lean();

    res.json({
      symbol,
      timeframe,
      interval,
      candles: formattedCandles,
      count: formattedCandles.length,
      metadata: cache
        ? {
            oldestTime: cache.oldestTime,
            newestTime: cache.newestTime,
            candleCount: cache.candleCount,
            lastFetched: cache.lastFetched,
            lastUpdated: cache.lastUpdated,
          }
        : null,
    });
  } catch (error: any) {
    console.error('Error fetching time series:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
});

/**
 * GET /api/timeseries/:symbol
 * Get all timeframes for a symbol
 */
router.get('/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;

    const result: Record<string, any> = {
      symbol,
      timeframes: {},
    };

    // Get data for each timeframe
    for (const config of TIMEFRAME_CONFIGS) {
      const candles = await MarketCandle.find({
        symbol,
        interval: config.interval,
      })
        .sort({ time: 1 })
        .lean()
        .limit(config.limit);

      if (candles.length > 0) {
        result.timeframes[config.name] = {
          interval: config.interval,
          candles: candles.map((candle) => ({
            datetime: new Date(candle.time).toISOString(),
            open: candle.open.toString(),
            high: candle.high.toString(),
            low: candle.low.toString(),
            close: candle.close.toString(),
            volume: candle.volume?.toString(),
          })),
          count: candles.length,
        };
      }
    }

    res.json(result);
  } catch (error: any) {
    console.error('Error fetching time series:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
});

/**
 * GET /api/timeseries/status
 * Get scheduler status
 */
router.get('/status', async (_req: Request, res: Response) => {
  try {
    const status = timeSeriesScheduler.getStatus();
    res.json(status);
  } catch (error: any) {
    console.error('Error getting scheduler status:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
});

/**
 * GET /api/timeseries/cache/:symbol/:timeframe
 * Get cache metadata for a symbol and timeframe
 */
router.get('/cache/:symbol/:timeframe', async (req: Request, res: Response) => {
  try {
    const { symbol, timeframe } = req.params;
    const interval = getIntervalForTimeframe(timeframe);

    if (!interval) {
      return res.status(400).json({
        error: 'Invalid timeframe',
        message: `Timeframe must be one of: ${TIMEFRAME_CONFIGS.map(c => c.name).join(', ')}`,
      });
    }

    const cache = await DataCache.findOne({ symbol, interval }).lean();

    if (!cache) {
      return res.status(404).json({
        error: 'No cache found',
        message: `No cache data found for ${symbol} ${timeframe}`,
      });
    }

    res.json({
      symbol,
      timeframe,
      interval,
      oldestTime: cache.oldestTime,
      newestTime: cache.newestTime,
      candleCount: cache.candleCount,
      lastFetched: cache.lastFetched,
      lastUpdated: cache.lastUpdated,
    });
  } catch (error: any) {
    console.error('Error fetching cache:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
});

export default router;

