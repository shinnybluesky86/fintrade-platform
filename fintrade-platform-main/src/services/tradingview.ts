/**
 * TradingView Integration Service
 * 
 * Note: TradingView does not provide a public API for individual Pro accounts.
 * However, we can:
 * 1. Use TradingView logo URLs from their CDN
 * 2. Use TradingView-compatible symbol formats
 * 3. Format data to match TradingView's display conventions
 */

/**
 * Get TradingView logo URL for a symbol
 * TradingView stores logos at: https://symbol-search.tradingview.com/symbol_search/v3/?text={symbol}
 * Or we can use direct CDN: https://s3-symbol-logo.tradingview.com/{symbol}.svg
 */
export function getTradingViewLogo(symbol: string): string {
  // Clean symbol for logo URL
  const cleanSymbol = symbol
    .replace(/[:\/]/g, '-')
    .replace(/\s+/g, '-')
    .toUpperCase();
  
  // TradingView logo CDN format
  // Note: Not all symbols have logos, so we provide a fallback
  return `https://s3-symbol-logo.tradingview.com/${cleanSymbol}.svg`;
}

/**
 * Convert our internal symbol format to TradingView format
 * TradingView uses formats like:
 * - Forex: EURUSD (no slash)
 * - Stocks: NASDAQ:AAPL or NYSE:TSLA
 * - Crypto: BINANCE:BTCUSD
 * - Index: SP:SPX or DJ:DJI
 */
export function toTradingViewFormat(symbol: string, category: string): string {
  // Remove slashes for forex
  if (category === "Forex") {
    return symbol.replace(/\//g, '');
  }
  
  // Handle indices
  if (symbol.startsWith("I:")) {
    const indexName = symbol.replace("I:", "");
    const indexMap: Record<string, string> = {
      "DJI": "DJ:DJI",
      "NDX": "TVC:NDX",
      "SPX": "SP:SPX",
      "RUT": "TVC:RUT",
      "VIX": "TVC:VIX"
    };
    return indexMap[indexName] || `TVC:${indexName}`;
  }
  
  // Handle commodities
  if (category === "Commodities") {
    const commodityMap: Record<string, string> = {
      "XAU/USD": "TVC:GOLD",
      "XAG/USD": "TVC:SILVER",
      "XBR/USD": "TVC:BRENT",
      "WTI/USD": "TVC:USOIL",
      "NG/USD": "TVC:NATGAS"
    };
    return commodityMap[symbol] || symbol.replace(/\//g, '');
  }
  
  // Handle crypto
  if (category === "Crypto") {
    const cleanSymbol = symbol.replace(/\//g, '');
    // Try different exchanges
    return `BINANCE:${cleanSymbol}`;
  }
  
  // Handle stocks - try major exchanges
  if (category === "Stocks") {
    // Common NASDAQ stocks
    const nasdaqStocks = ["AAPL", "MSFT", "GOOGL", "AMZN", "TSLA", "META", "NFLX", "NVDA", "AMD", "INTC", "ADBE", "PYPL"];
    if (nasdaqStocks.includes(symbol)) {
      return `NASDAQ:${symbol}`;
    }
    // Common NYSE stocks
    return `NYSE:${symbol}`;
  }
  
  return symbol;
}

/**
 * Get change rate and percentage for a symbol
 */
export function calculateChangeRate(currentPrice: number, previousPrice: number | null): {
  change: number;
  changePercent: number;
  isPositive: boolean;
} {
  if (!previousPrice || previousPrice === 0) {
    return { change: 0, changePercent: 0, isPositive: true };
  }
  
  const change = currentPrice - previousPrice;
  const changePercent = (change / previousPrice) * 100;
  
  return {
    change,
    changePercent: Math.abs(changePercent),
    isPositive: change >= 0
  };
}

/**
 * Format price with appropriate decimals
 */
export function formatPrice(price: number, symbolType: string): string {
  if (symbolType === "Forex" || symbolType === "Crypto") {
    return price.toFixed(5);
  } else if (symbolType === "Commodities") {
    // Gold, Silver, Oil usually have 2 decimals
    if (price > 100) {
      return price.toFixed(2);
    }
    return price.toFixed(4);
  } else {
    // Stocks, Indices typically 2 decimals
    return price.toFixed(2);
  }
}

/**
 * Search TradingView symbols
 * This would typically call TradingView's search API, but since it's not available,
 * we'll use a mock/proxy approach or use their embeddable search widget
 */
export async function searchTradingViewSymbols(query: string): Promise<any[]> {
  // Since TradingView doesn't provide API access, we'll need to:
  // 1. Use TradingView's embeddable search widget
  // 2. Or implement our own symbol search based on known symbols
  // 3. Or use a proxy service if available
  
  // For now, return empty array - to be implemented with widget or proxy
  return [];
}

