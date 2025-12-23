import { Router } from "express";
import type { Request, Response } from "express";
import { getPrice } from "../services/dataProxy";

const router = Router();

// Simple test endpoint
router.get("/test", async (req: Request, res: Response) => {
  return res.json({
    status: "ok",
    message: "FinTrade API Proxy - Trading Data Service",
    timestamp: Date.now(),
    endpoints: [
      "GET /api/proxy/prices - Get trading symbol prices",
      "GET /api/proxy/candles - Get historical candle data",
      "GET /api/proxy/status - Service status"
    ],
    purpose: "Centralized trading data for multiple projects"
  });
});

// Simple prices endpoint - NOW USES REAL API DATA
// router.get("/prices", async (req: Request, res: Response) => {
//   const symbols = String(req.query.symbols || "").trim();
  
//   if (!symbols) {
//     return res.status(400).json({
//       error: "Symbols parameter is required",
//       example: "/api/proxy/prices?symbols=EUR/USD,GBP/USD"
//     });
//   }

//   // Fetch REAL prices from Twelve Data API via data proxy
//   const symbolList = symbols.split(",").map(s => s.trim()).filter(Boolean);
//   const prices: Record<string, number> = {};
//   const errors: Record<string, string> = {};
  
//   // Fetch prices in parallel (with rate limiting handled by data proxy)
//   const pricePromises = symbolList.map(async (symbol) => {
//     try {
//       const price = await getPrice(symbol);
//       if (price > 0) {
//         prices[symbol] = price;
//       } else {
//         errors[symbol] = "Price is zero or invalid";
//       }
//     } catch (error: any) {
//       errors[symbol] = error.message || "Failed to fetch price";
//       console.error(`Failed to fetch price for ${symbol}:`, error.message);
//     }
//   });

//   await Promise.allSettled(pricePromises);

//   return res.json({
//     prices,
//     errors: Object.keys(errors).length > 0 ? errors : undefined,
//     timestamp: Date.now(),
//     count: Object.keys(prices).length,
//     source: "twelve_data_api",
//     message: Object.keys(prices).length > 0 
//       ? `Successfully fetched ${Object.keys(prices).length} prices`
//       : "Failed to fetch prices - check API key configuration"
//   });
// });

// Status endpoint
router.get("/status", async (req: Request, res: Response) => {
  return res.json({
    status: "operational",
    timestamp: Date.now(),
    service: "FinTrade Trading Data Proxy",
    endpoints: [
      "GET /api/proxy/test - Service test endpoint",
      "GET /api/proxy/prices - Trading symbol prices",
      "GET /api/proxy/status - Service health status"
    ],
    message: "Trading data proxy service - Ready for multiple projects"
  });
});

export default router;
