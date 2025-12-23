/**
 * Market Hours Utility
 * Handles market categories and weekend price freezing
 */

export enum MarketCategory {
  FOREX = 'forex',
  COMMODITIES = 'commodities',
  INDICES = 'indices',
  STOCKS = 'stocks',
  CRYPTO = 'crypto',
}

/**
 * Detect market category from symbol name
 */
export function getMarketCategory(symbol: string): MarketCategory {
  const upperSymbol = symbol.toUpperCase();
  
  // Traditional forex currencies (for exclusion check)
  const forexCurrencies = ['EUR', 'GBP', 'USD', 'JPY', 'CHF', 'AUD', 'CAD', 'NZD', 'XAU', 'XAG'];
  
  // Commodities: Gold, Silver, Oil, Metals, Agricultural products, etc.
  // Check for commodity codes and patterns FIRST (before Crypto and Forex) to catch XAU/USD, XAG/USD, XBR/USD, WTI/USD, NG/USD, XPT/USD, etc.
  if (
    // Precious metals - check exact matches first for /USD pairs
    upperSymbol === 'XAU/USD' ||
    upperSymbol === 'XAG/USD' ||
    upperSymbol === 'XPT/USD' ||
    upperSymbol.includes('GOLD') ||
    upperSymbol.includes('SILVER') ||
    upperSymbol.includes('XAU') ||
    upperSymbol.includes('XAG') ||
    upperSymbol.includes('XPT') || // Platinum
    upperSymbol.includes('PLATIN') ||
    // Oil and energy - check exact matches first
    upperSymbol === 'XBR/USD' ||
    upperSymbol === 'WTI/USD' ||
    upperSymbol === 'NG/USD' ||
    upperSymbol.includes('OIL') ||
    upperSymbol.includes('WTI') ||
    upperSymbol.includes('BRENT') ||
    upperSymbol.includes('XBR') ||
    upperSymbol.includes('NATURAL GAS') ||
    upperSymbol.includes('GAS') ||
    upperSymbol === 'NG' || // Natural Gas
    upperSymbol.startsWith('NG/') ||
    // Metals
    upperSymbol.includes('COPPER') ||
    upperSymbol.includes('XG') ||
    upperSymbol.includes('ALUMIN') ||
    upperSymbol.includes('LMAHDS03') ||
    // Agricultural commodities (futures contracts)
    upperSymbol === 'W_1' || // Wheat
    upperSymbol === 'KC1' || // Coffee
    upperSymbol === 'CT1' || // Cotton
    upperSymbol === 'SB1' || // Sugar
    upperSymbol === 'CORN' || // Corn
    upperSymbol.includes('WHEAT') ||
    upperSymbol.includes('COFFEE') ||
    upperSymbol.includes('COTTON') ||
    upperSymbol.includes('SUGAR')
  ) {
    return MarketCategory.COMMODITIES;
  }
  
  // Check if symbol ends with /USD or /USDT (crypto format)
  // But exclude commodity symbols that we already checked above
  const cryptoPattern = /\/USD$|\/USDT$/;
  if (cryptoPattern.test(upperSymbol)) {
    // Extract the base currency (part before the slash)
    const symbolBase = upperSymbol.split('/')[0];
    // If base is NOT a traditional forex currency, it's crypto
    if (!forexCurrencies.includes(symbolBase)) {
      return MarketCategory.CRYPTO;
    }
  }
  
  // Also check for explicit crypto indicators
  if (
    upperSymbol.includes('BTC') ||
    upperSymbol.includes('ETH') ||
    upperSymbol.includes('USDT') ||
    upperSymbol.includes('USDC') ||
    upperSymbol.endsWith('-USD') ||
    upperSymbol.endsWith('-USDT') ||
    upperSymbol.includes('CRYPTO')
  ) {
    return MarketCategory.CRYPTO;
  }
  
  // Forex: contains currency pairs like EUR/USD, GBP/USD, USD/JPY, etc.
  // Only match traditional forex pairs (exclude XAU and XAG as they're commodities)
  const forexPattern = /^(EUR|GBP|USD|JPY|CHF|AUD|CAD|NZD)\/(EUR|GBP|USD|JPY|CHF|AUD|CAD|NZD)$/;
  if (forexPattern.test(upperSymbol.replace(/[^A-Z\/]/g, ''))) {
    return MarketCategory.FOREX;
  }
  
  // Indices: S&P, NASDAQ, Dow, FTSE, etc.
  if (
    upperSymbol.includes('SPX') ||
    upperSymbol.includes('SP500') ||
    upperSymbol.includes('S&P') ||
    upperSymbol.includes('NASDAQ') ||
    upperSymbol.includes('NDX') ||
    upperSymbol.includes('DOW') ||
    upperSymbol.includes('DJI') ||
    upperSymbol.includes('FTSE') ||
    upperSymbol.includes('DAX') ||
    upperSymbol.includes('NIKKEI') ||
    upperSymbol.includes('CAC') ||
    upperSymbol.includes('INDEX')
  ) {
    return MarketCategory.INDICES;
  }
  
  // Stocks: Default for anything else that looks like a stock symbol
  // Usually single words or short codes without slashes
  if (!upperSymbol.includes('/') && !upperSymbol.includes('-')) {
    return MarketCategory.STOCKS;
  }
  
  // Default to Forex for currency-like pairs
  return MarketCategory.FOREX;
}

/**
 * Check if market is currently closed (weekend for non-Crypto markets)
 * All non-Crypto markets: Closed Saturday and Sunday
 * Crypto: Never closed (24/7)
 * Markets are open Monday-Friday
 */
export function isMarketClosed(symbol: string): boolean {
  const category = getMarketCategory(symbol);
  
  // Crypto never closes (24/7)
  if (category === MarketCategory.CRYPTO) {
    return false;
  }
  
  // All other markets (Forex, Commodities, Indices, Stocks) are closed on weekends
  const now = new Date();
  const dayOfWeek = now.getUTCDay(); // 0 = Sunday, 6 = Saturday
  
  // Saturday (all day) or Sunday (all day) - closed
  if (dayOfWeek === 6 || dayOfWeek === 0) {
    return true;
  }
  
  // Monday-Friday - open
  return false;
}

/**
 * Get the last working day (Friday) timestamp for weekend price reference
 * Returns Friday 23:59:59 UTC timestamp
 */
export function getLastWorkingDayTimestamp(): number {
  const now = new Date();
  const dayOfWeek = now.getUTCDay();
  
  // If it's Saturday or Sunday, go back to Friday
  let daysToSubtract = 0;
  if (dayOfWeek === 6) {
    daysToSubtract = 1; // Saturday -> Friday
  } else if (dayOfWeek === 0) {
    daysToSubtract = 2; // Sunday -> Friday
  }
  
  const lastWorkingDay = new Date(now);
  lastWorkingDay.setUTCDate(now.getUTCDate() - daysToSubtract);
  lastWorkingDay.setUTCHours(23, 59, 59, 999); // Friday 23:59:59 UTC
  
  return Math.floor(lastWorkingDay.getTime() / 1000);
}

/**
 * Check if a timestamp is from the last working day (Friday)
 */
export function isFromLastWorkingDay(timestamp: number): boolean {
  const lastWorkingTimestamp = getLastWorkingDayTimestamp();
  const timestampDate = new Date(timestamp * 1000);
  const lastWorkingDate = new Date(lastWorkingTimestamp * 1000);
  
  // Check if timestamp is from the same day as last working day
  return (
    timestampDate.getUTCFullYear() === lastWorkingDate.getUTCFullYear() &&
    timestampDate.getUTCMonth() === lastWorkingDate.getUTCMonth() &&
    timestampDate.getUTCDate() === lastWorkingDate.getUTCDate()
  );
}

