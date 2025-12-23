/**
 * Static symbol configuration
 * This replaces MongoDB queries for symbol lists
 * Chart data still uses MongoDB for historical candles
 */

export type SymbolItem = {
  name: string;
  displayName: string;
  logo?: string;
  tradingViewSymbol?: string;
  exchange?: string;
};

export type Group = {
  name: string;
  symbols: SymbolItem[];
};

export const symbolsGroups: Group[] = [
  {
    name: "Forex",
    symbols: [
      { name: "EUR/USD", displayName: "EURUSD" },
      { name: "GBP/USD", displayName: "GBPUSD" },
      { name: "USD/JPY", displayName: "USDJPY" },
      { name: "USD/CHF", displayName: "USDCHF" },
      { name: "AUD/USD", displayName: "AUDUSD" },
      { name: "USD/CAD", displayName: "USDCAD" },
      { name: "NZD/USD", displayName: "NZDUSD" },
      { name: "EUR/GBP", displayName: "EURGBP" },
      { name: "EUR/JPY", displayName: "EURJPY" },
      { name: "GBP/JPY", displayName: "GBPJPY" },
      { name: "EUR/CHF", displayName: "EURCHF" },
      { name: "AUD/JPY", displayName: "AUDJPY" },
      { name: "CAD/JPY", displayName: "CADJPY" },
      { name: "USD/SGD", displayName: "USDSGD" },
      { name: "USD/HKD", displayName: "USDHKD" },
      { name: "USD/MXN", displayName: "USDMXN" },
      { name: "USD/ZAR", displayName: "USDZAR" },
      { name: "USD/TRY", displayName: "USDTRY" },
      { name: "USD/AED", displayName: "USDAED" },
      { name: "USD/SAR", displayName: "USDSAR" },
      { name: "USD/GHS", displayName: "USDGHS" },
      { name: "USD/DKK", displayName: "USDDKK" },
      { name: "USD/SEK", displayName: "USDSEK" },
      { name: "EUR/PLN", displayName: "EURPLN" },
      { name: "NZD/CAD", displayName: "NZDCAD" },
      { name: "GBP/CAD", displayName: "GBPCAD" },
      { name: "EUR/NOK", displayName: "EURNOK" },
      { name: "AUD/CHF", displayName: "AUDCHF" },
      { name: "GBP/CHF", displayName: "GBPCHF" },
      { name: "EUR/CAD", displayName: "EURCAD" },
      { name: "EUR/AUD", displayName: "EURAUD" },
      { name: "NZD/JPY", displayName: "NZDJPY" },
      { name: "AUD/CAD", displayName: "AUDCAD" },
      { name: "CAD/CHF", displayName: "CADCHF" },
      { name: "GBP/NZD", displayName: "GBPNZD" },
      { name: "EUR/NZD", displayName: "EURNZD" },
      { name: "EUR/DKK", displayName: "EURDKK" },
      { name: "NZD/CHF", displayName: "NZDCHF" },
      { name: "EUR/HUF", displayName: "EURHUF" },
      { name: "CHF/JPY", displayName: "CHFJPY" },
      { name: "AUD/NZD", displayName: "AUDNZD" },
      { name: "GBP/AUD", displayName: "GBPAUD" },
    ],
  },
  {
    name: "Index",
    symbols: [
      { name: "CHA50", displayName: "CHA50" },
      { name: "AUS200", displayName: "AUS200" },
      { name: "EUSTX50", displayName: "EUSTX50" },
      { name: "FRA40", displayName: "FRA40" },
      { name: "ND25", displayName: "ND25" },
      { name: "SMI", displayName: "SMI" },
      { name: "TWRIC", displayName: "TWRIC" },
      { name: "SG20", displayName: "SG20" },
      { name: "ESP35", displayName: "ESP35" },
      { name: "NAS100", displayName: "NAS100" },
      { name: "US30", displayName: "US30" },
      { name: "JPN225", displayName: "JPN225" },
    ],
  },
  {
    name: "Commodities",
    symbols: [
      { name: "XAU/USD", displayName: "GOLD" },
      { name: "XAG/USD", displayName: "SILVER" },
      { name: "XBR/USD", displayName: "BRENT" },
      { name: "WTI/USD", displayName: "USOIL" },
      { name: "W_1", displayName: "WHEAT" },
      { name: "NG/USD", displayName: "NATURA" },
      { name: "XG/USD", displayName: "COPPER" },
      { name: "KC1", displayName: "COFFEE" },
      { name: "LMAHDS03", displayName: "ALUMIN" },
      { name: "XPT/USD", displayName: "PLATIN" },
      { name: "CT1", displayName: "COTTON" },
      { name: "SB1", displayName: "SUGAR" },
      { name: "CORN", displayName: "CORN" },
    ],
  },
  {
    name: "Stocks",
    symbols: [
      { name: "TSLA", displayName: "TSLA" },
      { name: "AAPL", displayName: "AAPL" },
      { name: "META", displayName: "META" },
      { name: "MSFT", displayName: "MSFT" },
      { name: "AMZN", displayName: "AMZN" },
      { name: "NFLX", displayName: "NFLX" },
      { name: "GOOGL", displayName: "GOOGL" },
      { name: "INTC", displayName: "INTC" },
      { name: "PYPL", displayName: "PYPL" },
      { name: "NCB", displayName: "NCB" },
      { name: "BABA", displayName: "BABA" },
      { name: "NVDA", displayName: "Nvidia" },
      { name: "EBAY", displayName: "EBAY" },
      { name: "IBM", displayName: "IBM" },
      { name: "HSBC", displayName: "HSBC" },
    ],
  },
];

/**
 * Get symbols for a specific category
 */
export function getSymbolsForCategory(category: string): string[] {
  const categoryMap: Record<string, string> = {
    "Forex": "Forex",
    "Crypto": "Crypto",
    "Commodities": "Commodities",
    "Index": "Index",
    "Indices": "Index", // Map "Indices" to "Index"
    "Stocks": "Stocks",
  };

  const normalizedCategory = categoryMap[category] || category;
  const group = symbolsGroups.find((g) => g.name === normalizedCategory);
  
  if (!group) {
    return [];
  }

  return group.symbols.map((s) => s.name);
}

/**
 * Get symbol metadata (name, category, spread)
 * Spread defaults based on category
 */
export function getSymbolMetadata(symbol: string): { name: string; category: string; spread: number } {
  // Find symbol in groups
  for (const group of symbolsGroups) {
    const symbolItem = group.symbols.find((s) => s.name === symbol);
    if (symbolItem) {
      // Default spread based on category
      let spread = 0.003; // Default for Forex/Crypto
      
      if (group.name === "Commodities") {
        spread = 0.01; // Commodities typically have higher spreads
      } else if (group.name === "Stocks") {
        spread = 0.01; // Stocks have higher spreads
      } else if (group.name === "Index") {
        spread = 0.1; // Indices have even higher spreads
      }

      return {
        name: symbolItem.displayName || symbolItem.name,
        category: group.name,
        spread,
      };
    }
  }

  // Default metadata if symbol not found
  return {
    name: symbol,
    category: "Unknown",
    spread: 0.003,
  };
}

/**
 * Get all symbols metadata for a category
 */
export function getSymbolsMetadataForCategory(category: string): Record<string, { name: string; category: string; spread: number }> {
  const symbols = getSymbolsForCategory(category);
  const metadata: Record<string, { name: string; category: string; spread: number }> = {};

  symbols.forEach((symbol) => {
    metadata[symbol] = getSymbolMetadata(symbol);
  });

  return metadata;
}

