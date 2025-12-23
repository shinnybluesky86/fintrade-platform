import { Router } from "express";
import type { Request, Response } from "express";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";

const router = Router();

// ========== API KEY MANAGEMENT ==========
interface ApiKey {
  key: string;
  name: string;
  project: string;
  rateLimit: number; // requests per minute
  createdAt: Date;
  lastUsed?: Date;
  isActive: boolean;
}

// In-memory API key storage (use database in production)
const apiKeys = new Map<string, ApiKey>();

// Generate a new API key for external projects
function generateApiKey(projectName: string, rateLimitPerMinute = 100): string {
  const key = `fintrade_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  apiKeys.set(key, {
    key,
    name: `${projectName} API Key`,
    project: projectName,
    rateLimit: rateLimitPerMinute,
    createdAt: new Date(),
    isActive: true
  });
  return key;
}

// Validate API key
function validateApiKey(key: string): ApiKey | null {
  const apiKey = apiKeys.get(key);
  if (!apiKey || !apiKey.isActive) return null;
  
  // Update last used timestamp
  apiKey.lastUsed = new Date();
  return apiKey;
}

// ========== DYNAMIC RATE LIMITING ==========
function createRateLimit(requestsPerMinute: number) {
  return rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: requestsPerMinute,
    message: {
      error: "Rate limit exceeded",
      message: `Too many requests. Limit: ${requestsPerMinute} requests per minute`,
      retryAfter: 60
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // Skip rate limiting for status endpoints
      return req.path.includes('/status') || req.path.includes('/health');
    }
  });
}

// ========== API KEY MIDDLEWARE ==========
function apiKeyMiddleware(req: Request, res: Response, next: any) {
  const apiKey = req.headers['x-api-key'] as string;
  
  if (!apiKey) {
    return res.status(401).json({
      error: "API key required",
      message: "Include your API key in the X-API-Key header",
      example: "X-API-Key: fintrade_1234567890_abcdef123"
    });
  }

  const validKey = validateApiKey(apiKey);
  if (!validKey) {
    return res.status(401).json({
      error: "Invalid API key",
      message: "The provided API key is invalid or inactive"
    });
  }

  // Attach API key info to request
  (req as any).apiKey = validKey;
  next();
}

// ========== USAGE TRACKING ==========
interface UsageStats {
  requests: number;
  lastRequest: Date;
  dailyRequests: number;
  monthlyRequests: number;
}

const usageStats = new Map<string, UsageStats>();

function trackUsage(apiKey: string) {
  const stats = usageStats.get(apiKey) || {
    requests: 0,
    lastRequest: new Date(),
    dailyRequests: 0,
    monthlyRequests: 0
  };

  stats.requests++;
  stats.lastRequest = new Date();
  
  // Reset daily/monthly counters (simplified logic)
  const now = new Date();
  if (now.getDate() !== stats.lastRequest.getDate()) {
    stats.dailyRequests = 0;
  }
  if (now.getMonth() !== stats.lastRequest.getMonth()) {
    stats.monthlyRequests = 0;
  }
  
  stats.dailyRequests++;
  stats.monthlyRequests++;
  
  usageStats.set(apiKey, stats);
}

// ========== API KEY MANAGEMENT ENDPOINTS ==========

/**
 * POST /api/proxy/generate-key
 * 
 * Generate a new API key for external projects
 * 
 * Body:
 * {
 *   "projectName": "My Trading App",
 *   "rateLimitPerMinute": 100
 * }
 */
router.post("/generate-key", async (req: Request, res: Response) => {
  const { projectName, rateLimitPerMinute = 100 } = req.body;
  
  if (!projectName) {
    return res.status(400).json({
      error: "Project name is required",
      example: {
        projectName: "My Trading App",
        rateLimitPerMinute: 100
      }
    });
  }

  const apiKey = generateApiKey(projectName, rateLimitPerMinute);
  
  return res.json({
    success: true,
    apiKey,
    project: projectName,
    rateLimit: rateLimitPerMinute,
    message: "API key generated successfully. Store it securely!",
    usage: {
      header: "X-API-Key",
      example: `curl -H "X-API-Key: ${apiKey}" https://your-domain.com/api/proxy/prices?symbols=EURUSD`
    }
  });
});

/**
 * GET /api/proxy/keys
 * 
 * List all API keys (for admin purposes)
 */
router.get("/keys", async (req: Request, res: Response) => {
  const keys = Array.from(apiKeys.values()).map(key => ({
    name: key.name,
    project: key.project,
    rateLimit: key.rateLimit,
    createdAt: key.createdAt,
    lastUsed: key.lastUsed,
    isActive: key.isActive,
    // Don't expose the actual key for security
    keyPreview: key.key.substring(0, 20) + "..."
  }));

  return res.json({
    keys,
    total: keys.length,
    active: keys.filter(k => k.isActive).length
  });
});

/**
 * GET /api/proxy/usage/:apiKey
 * 
 * Get usage statistics for an API key
 */
router.get("/usage/:apiKey", async (req: Request, res: Response) => {
  const { apiKey } = req.params;
  const stats = usageStats.get(apiKey);
  
  if (!stats) {
    return res.status(404).json({
      error: "API key not found or no usage data available"
    });
  }

  return res.json({
    apiKey: apiKey.substring(0, 20) + "...",
    stats: {
      totalRequests: stats.requests,
      lastRequest: stats.lastRequest,
      dailyRequests: stats.dailyRequests,
      monthlyRequests: stats.monthlyRequests
    }
  });
});

// ========== PROTECTED PROXY ENDPOINTS ==========

/**
 * GET /api/proxy/v1/prices
 * 
 * Protected version of the prices endpoint with API key authentication
 */
router.get("/v1/prices", apiKeyMiddleware, createRateLimit(100), async (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  trackUsage(apiKey.key);
  
  const symbols = String(req.query.symbols || "").trim();
  const format = String(req.query.format || "detailed");
  
  if (!symbols) {
    return res.status(400).json({
      error: "Symbols parameter is required",
      example: "/api/proxy/v1/prices?symbols=EURUSD,GBPUSD,BTCUSD"
    });
  }

  const symbolList = symbols.split(",").map(s => s.trim()).filter(Boolean);
  
  try {
    // Import the price fetching function from the main proxy
    const { getMultiSourcePrices } = await import('./proxy');
    const prices = await getMultiSourcePrices(symbolList);
    
    if (format === "simple") {
      const simplePrices: Record<string, number> = {};
      Object.keys(prices).forEach(symbol => {
        simplePrices[symbol] = prices[symbol].price;
      });
      
      return res.json({
        prices: simplePrices,
        timestamp: Date.now(),
        count: Object.keys(simplePrices).length,
        apiKey: apiKey.project,
        rateLimit: apiKey.rateLimit
      });
    }
    
    return res.json({
      prices,
      timestamp: Date.now(),
      count: Object.keys(prices).length,
      sources: [...new Set(Object.values(prices).map((p: any) => p.source))],
      cache_status: "hit",
      apiKey: apiKey.project,
      rateLimit: apiKey.rateLimit
    });
    
  } catch (error: any) {
    return res.status(500).json({
      error: "Failed to fetch prices",
      details: error.message
    });
  }
});

/**
 * GET /api/proxy/v1/candles
 * 
 * Protected version of the candles endpoint
 */
router.get("/v1/candles", apiKeyMiddleware, createRateLimit(50), async (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  trackUsage(apiKey.key);
  
  const symbol = String(req.query.symbol || "").trim();
  const interval = String(req.query.interval || "5");
  const limit = Math.min(Number(req.query.limit || 100), 1000);
  const source = String(req.query.source || "twelve_data");
  
  if (!symbol) {
    return res.status(400).json({
      error: "Symbol parameter is required",
      example: "/api/proxy/v1/candles?symbol=EURUSD&interval=5&limit=100"
    });
  }

  try {
    // Import the candle fetching function from the main proxy
    const { getCachedData, setCachedData } = await import('./proxy');
    const cacheKey = `candles_${symbol}_${interval}_${limit}_${source}`;
    const cached = getCachedData(cacheKey);
    
    if (cached) {
      return res.json({
        ...cached,
        cache_status: "hit",
        apiKey: apiKey.project
      });
    }

    // Fetch fresh data (simplified - in real implementation, import the full function)
    const result = {
      symbol,
      interval,
      candles: [], // Would be populated by actual candle fetching
      count: 0,
      timestamp: Date.now(),
      source,
      cache_status: "miss",
      apiKey: apiKey.project
    };

    return res.json(result);
    
  } catch (error: any) {
    return res.status(500).json({
      error: "Failed to fetch candles",
      details: error.message
    });
  }
});

/**
 * GET /api/proxy/v1/status
 * 
 * Enhanced status endpoint with API key information
 */
router.get("/v1/status", apiKeyMiddleware, async (req: Request, res: Response) => {
  const apiKey = (req as any).apiKey;
  const stats = usageStats.get(apiKey.key);
  
  return res.json({
    status: "operational",
    timestamp: Date.now(),
    apiKey: {
      project: apiKey.project,
      rateLimit: apiKey.rateLimit,
      createdAt: apiKey.createdAt,
      lastUsed: apiKey.lastUsed
    },
    usage: stats ? {
      totalRequests: stats.requests,
      dailyRequests: stats.dailyRequests,
      monthlyRequests: stats.monthlyRequests,
      lastRequest: stats.lastRequest
    } : null,
    endpoints: [
      "GET /api/proxy/v1/prices - Ultra-fast price data (authenticated)",
      "GET /api/proxy/v1/candles - Historical candle data (authenticated)", 
      "GET /api/proxy/v1/status - API health status (authenticated)",
      "POST /api/proxy/generate-key - Generate new API key",
      "GET /api/proxy/keys - List all API keys (admin)"
    ],
    rate_limit: `${apiKey.rateLimit} requests per minute`,
    sources: ["twelve_data", "polygon", "fmp", "yahoo"]
  });
});

export default router;
