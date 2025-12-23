import { Router } from 'express';
import type { Request, Response } from 'express';
import { getCandles, getPrice, wsPool, getRateLimitStatus } from '../services/dataProxy';

const router = Router();

// CORS middleware for data-proxy endpoints (allow external projects)
router.use((req: Request, res: Response, next: () => void) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

/**
 * GET /api/data-proxy/candles/*symbol
 * Accepts symbols containing slashes, e.g. WTI/USD
 * Query params: interval (string), limit (number)
 */
router.get('/candles/*symbol', async (req: Request, res: Response) => {
  const raw = (req.params as any)?.symbol;
  const symbolParam = Array.isArray(raw) ? raw.join('/') : String(raw || '');
  const symbol = decodeURIComponent(symbolParam);
  const interval = req.query.interval as string || '5';
  const limit = Number.parseInt(req.query.limit as string || '1000', 10);
  
  if (!symbol) {
    return res.status(400).json({ error: 'Symbol parameter is required' });
  }
  
  try {
    const candles = await getCandles(symbol, interval, limit);
    
    res.json({
      symbol,
      interval,
      limit,
      candles: candles.map(c => ({
        time: c.time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
      })),
      count: candles.length,
      cached: candles.length > 0 && candles[0]?.cachedAt ? candles[0].cachedAt > Date.now() - 60000 : false,
    });
  } catch (error: any) {
    console.error(`Error getting candles for ${symbol}:`, error.message);
    res.status(500).json({
      error: 'Failed to fetch candle data',
      details: error.message,
    });
  }
});

/**
 * GET /api/data-proxy/price/:symbol
 * Get latest price for a symbol
 */
// router.get('/price/:symbol', async (req: Request, res: Response) => {
//   const symbol = req.params.symbol;
  
//   if (!symbol) {
//     return res.status(400).json({ error: 'Symbol parameter is required' });
//   }
  
//   try {
//     const price = await getPrice(symbol);
    
//     if (price > 0) {
//       res.json({
//         symbol,
//         price,
//         timestamp: Date.now(),
//         source: 'twelve_data',
//       });
//     } else {
//       res.status(404).json({
//         error: 'Price not available for symbol',
//         symbol,
//       });
//     }
//   } catch (error: any) {
//     console.error(`Error getting price for ${symbol}:`, error.message);
//     res.status(500).json({
//       error: 'Failed to fetch price',
//       details: error.message,
//     });
//   }
// });

/**
 * GET /api/data-proxy/prices
 * Get latest prices for multiple symbols
 * Query params: symbols (comma-separated)
 */
// router.get('/prices', async (req: Request, res: Response) => {
//   const symbolsParam = req.query.symbols as string;
  
//   if (!symbolsParam) {
//     return res.status(400).json({ error: 'Symbols parameter is required (comma-separated)' });
//   }
  
//   const symbols = symbolsParam.split(',').map(s => s.trim()).filter(Boolean);
  
//   if (symbols.length === 0) {
//     return res.status(400).json({ error: 'At least one symbol is required' });
//   }
  
//   try {
//     const pricePromises = symbols.map(async (symbol) => {
//       const price = await getPrice(symbol);
//       return { symbol, price: price > 0 ? price : null };
//     });
    
//     const results = await Promise.all(pricePromises);
//     const prices: Record<string, number> = {};
    
//     results.forEach(({ symbol, price }) => {
//       if (price !== null) {
//         prices[symbol] = price;
//       }
//     });
    
//     res.json({
//       prices,
//       timestamp: Date.now(),
//       source: 'twelve_data',
//       successful: Object.keys(prices).length,
//       failed: symbols.length - Object.keys(prices).length,
//     });
//   } catch (error: any) {
//     console.error('Error getting prices:', error.message);
//     res.status(500).json({
//       error: 'Failed to fetch prices',
//       details: error.message,
//     });
//   }
// });

/**
 * GET /api/data-proxy/stream
 * Server-Sent Events (SSE) stream for real-time price updates
 * Query params: symbols (comma-separated)
 */
// router.get('/stream', async (req: Request, res: Response) => {
//   const symbolsParam = req.query.symbols as string;
  
//   if (!symbolsParam) {
//     return res.status(400).json({ error: 'Symbols parameter is required (comma-separated)' });
//   }
  
//   const symbols = symbolsParam.split(',').map(s => s.trim()).filter(Boolean);
  
//   if (symbols.length === 0) {
//     return res.status(400).json({ error: 'At least one symbol is required' });
//   }
  
//   // Set up SSE headers
//   res.setHeader('Content-Type', 'text/event-stream');
//   res.setHeader('Cache-Control', 'no-cache, no-transform');
//   res.setHeader('Connection', 'keep-alive');
//   res.setHeader('Access-Control-Allow-Origin', '*');
//   (res as any).flushHeaders?.();
  
//   const send = (data: any) => {
//     try {
//       res.write(`data: ${JSON.stringify(data)}\n\n`);
//     } catch (error) {
//       console.error('Error sending SSE data:', error);
//     }
//   };
  
//   // Send initial prices
//   try {
//     const initialPrices: Record<string, number> = {};
//     const pricePromises = symbols.map(async (symbol) => {
//       const price = await getPrice(symbol);
//       if (price > 0) {
//         initialPrices[symbol] = price;
//       }
//     });
    
//     await Promise.all(pricePromises);
    
//     send({
//       type: 'initial',
//       data: {
//         prices: initialPrices,
//         timestamp: Date.now(),
//       },
//     });
//   } catch (error) {
//     console.error('Error sending initial prices:', error);
//   }
  
//   // Subscribe to WebSocket updates
//   const streamId = `stream_${Date.now()}_${Math.random()}`;
  
//   wsPool.addSubscriber(streamId, send, symbols);
  
//   // Clean up on client disconnect
//   req.on('close', () => {
//     wsPool.removeSubscriber(streamId);
//   });
  
//   // Keep connection alive with heartbeat
//   const heartbeat = setInterval(() => {
//     try {
//       send({ type: 'heartbeat', timestamp: Date.now() });
//     } catch (error) {
//       clearInterval(heartbeat);
//     }
//   }, 30000); // Every 30 seconds
  
//   req.on('close', () => {
//     clearInterval(heartbeat);
//   });
// });

/**
 * GET /api/data-proxy/status
 * Get rate limit status and connection info
 */
router.get('/status', async (req: Request, res: Response) => {
  try {
    const rateLimitStatus = getRateLimitStatus();
    const wsConnected = wsPool.isConnected();
    
    res.json({
      rateLimits: rateLimitStatus,
      websocket: {
        connected: wsConnected,
      },
      timestamp: Date.now(),
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to get status',
      details: error.message,
    });
  }
});

export default router;
