import { getTradingViewLogo, toTradingViewFormat } from "../services/tradingview";
import { getSymbolLogo } from "../services/symbolLogos";

export type SymbolItem = {
  name: string;
  displayName: string;
  logo?: string; // TradingView logo URL
  tradingViewSymbol?: string; // TradingView format symbol
  exchange?: string; // Exchange name (NYSE, NASDAQ, BINANCE, etc.)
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
      { name: "I:DJI", displayName: "DOW" },
      { name: "I:NDX", displayName: "NDX" },
      { name: "I:SPX", displayName: "SPX" },
      { name: "I:RUT", displayName: "RUT" },
      { name: "I:VIX", displayName: "VIX" },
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
      { name: "WMT", displayName: "WMT" },
      { name: "V", displayName: "V" },
      { name: "MA", displayName: "MA" },
      { name: "BABA", displayName: "BABA" },
      { name: "AMC", displayName: "AMC" },
      { name: "T", displayName: "T" },
      { name: "BLK", displayName: "BLK" },
      { name: "CAT", displayName: "CAT" },
      { name: "C", displayName: "C" },
      { name: "GME", displayName: "GME" },
      { name: "CRM", displayName: "CRM" },
      { name: "DIS", displayName: "DIS" },
      { name: "SHOP", displayName: "SHOP" },
      { name: "DELL", displayName: "DELL" },
      { name: "BA", displayName: "BA" },
      { name: "XOM", displayName: "XOM" },
      { name: "ZM", displayName: "ZM" },
      { name: "ADBE", displayName: "ADBE" },
      { name: "ABNB", displayName: "ABNB" },
      { name: "AMD", displayName: "AMD" },
      { name: "COKE", displayName: "COKE" },
      { name: "CSCO", displayName: "CISCO" },
      { name: "MU", displayName: "MU" },
      { name: "SMCI", displayName: "SMCI" },
      { name: "COIN", displayName: "COIN" },
      { name: "DJT", displayName: "DJT" },
      { name: "HOOD", displayName: "HOOD" },
      { name: "QCOM", displayName: "QCOM" },
      { name: "NVDA", displayName: "Nvidia" },
      { name: "EBAY", displayName: "EBAY" },
      { name: "IBM", displayName: "IBM" },
      { name: "HSBC", displayName: "HSBC" },
      { name: "MCD", displayName: "MCD" },
      { name: "SNAP", displayName: "SNAP" },
    ],
  },

  {
    name: "Crypto",
    symbols: [
      { name: "BTC/USD", displayName: "BTCUSD" },
      { name: "ETH/USD", displayName: "ETHUSD" },
      { name: "LTC/USD", displayName: "LTCUSD" },
      { name: "XRP/USD", displayName: "XRPUSD" },
      { name: "BNB/USD", displayName: "BNB" },
      { name: "SOL/USD", displayName: "SOLUSD" },
      { name: "USDC/USD", displayName: "USDC" },
      { name: "ADA/USD", displayName: "ADAUSD" },
      { name: "DOGE/USD", displayName: "DOGEUS" },
      { name: "DOT/USD", displayName: "DOTUSD" },
      { name: "TRX/USD", displayName: "TRXUSD" },
      { name: "AVAX/USD", displayName: "AVAXUS" },
      { name: "LINK/USD", displayName: "LINKUS" },
      { name: "XLM/USD", displayName: "XLMUSD" },
      { name: "BCH/USD", displayName: "BCHUSD" },
      { name: "TON/USD", displayName: "TONUSD" },
      { name: "CRO/USD", displayName: "CROUSD" },
      { name: "DAI/USD", displayName: "DAIUSD" },
      { name: "XMR/USD", displayName: "XMRUSD" },
      { name: "AAVE/USD", displayName: "AAVEUS" },
      { name: "NEAR/USD", displayName: "NEARUS" },
      { name: "LPT/USD", displayName: "LPTUSD" },
      { name: "ICP/USD", displayName: "ICPUSD" },
      { name: "APT/USD", displayName: "APTUSD" },
      { name: "UNI/USD", displayName: "UNIUSD" },
      { name: "IMX/USD", displayName: "IMXUSD" },
      { name: "LDO/USD", displayName: "LDOUSD" },
      { name: "TAO/USD", displayName: "TAOUSD" },
      { name: "ALGO/USD", displayName: "ALGOUS" },
      { name: "CHZ/USD", displayName: "CHZUSD" },
      { name: "ETC/USD", displayName: "ETCUSD" },
      { name: "CKB/USD", displayName: "CKBUSD" },
      { name: "AXS/USD", displayName: "AXSUSD" },
      { name: "CRV/USD", displayName: "CRVUSD" },
      { name: "EOS/AUD", displayName: "EOSUSD" },
    ],
  },
];

export const allSymbols = symbolsGroups.flatMap((g) =>
  g.symbols.map((s) => s.name)
);

export const isIndexSymbol = (s: string) => {
  // Check if symbol starts with "I:" (TradingView format) or is in Index group
  if (s.startsWith("I:")) return true;
  const indexGroup = symbolsGroups.find((g) => g.name === "Index");
  return indexGroup?.symbols.some((symbol) => symbol.name === s) ?? false;
};

/**
 * Get decimal precision for a symbol based on its category
 * Forex: 5 decimals
 * Index: 2 decimals
 * Commodities: 2 decimals
 * Stocks: 2 decimals
 * Crypto: 3 decimals
 */
export function getSymbolPrecision(symbol: string): number {
  // Index: 2 decimals
  if (isIndexSymbol(symbol)) {
    return 2;
  }

  // Find which group the symbol belongs to
  for (const group of symbolsGroups) {
    const found = group.symbols.find((s) => s.name === symbol);
    if (found) {
      if (group.name === "Forex") {
        return 5; // Forex: 5 decimals
      } else if (group.name === "Commodities") {
        return 2; // Commodities: 2 decimals
      } else if (group.name === "Stocks") {
        return 2; // Stocks: 2 decimals
      } else if (group.name === "Crypto") {
        return 3; // Crypto: 3 decimals
      } else if (group.name === "Index") {
        return 2; // Index: 2 decimals (fallback)
      }
    }
  }

  // Default to 5 decimals (Forex format)
  return 5;
}

/**
 * Enrich symbols with logos and additional metadata
 * Assigns logos for all categories (temporarily restored for testing)
 */
export function enrichSymbolsWithTradingView(symbolsGroups: Group[]): Group[] {
  return symbolsGroups.map(group => ({
    ...group,
    symbols: group.symbols.map(symbol => {
      let logo: string | undefined = undefined;
      
      const logoData = getSymbolLogo(symbol.name, group.name);
      
      // Stocks: Single logo URL string
      if (group.name === "Stocks") {
        if (typeof logoData === "string" && logoData.length > 0) {
          logo = logoData;
        }
        if (!logo || logo.trim() === "") {
          logo = undefined;
        }
      }
      // Forex: Array of country codes - join with comma
      else if (group.name === "Forex") {
        if (Array.isArray(logoData) && logoData.length === 2) {
          logo = logoData.join(","); // Store as "eu,us" for EUR/USD
        }
      }
      // Other categories: Single logo URL string
      else {
        if (typeof logoData === "string" && logoData.length > 0) {
          logo = logoData;
        }
        if (!logo || logo.trim() === "") {
          logo = undefined;
        }
      }
      
      return {
        ...symbol,
        logo,
        tradingViewSymbol: toTradingViewFormat(symbol.name, group.name),
        exchange: getExchangeForSymbol(symbol.name, group.name)
      };
    })
  }));
}

/**
 * Get exchange name for a symbol
 */
function getExchangeForSymbol(symbol: string, category: string): string {
  if (category === "Forex") return "FX";
  if (category === "Crypto") return "BINANCE";
  if (symbol.startsWith("I:")) return "INDICES";
  
  // Common NASDAQ stocks
  const nasdaqStocks = ["AAPL", "MSFT", "GOOGL", "AMZN", "TSLA", "META", "NFLX", "NVDA", "AMD", "INTC", "ADBE", "PYPL"];
  if (nasdaqStocks.includes(symbol)) return "NASDAQ";
  
  // Common NYSE stocks
  const nyseStocks = ["WMT", "V", "MA", "T", "BLK", "CAT", "C", "XOM", "DJT"];
  if (nyseStocks.includes(symbol)) return "NYSE";
  
  if (category === "Commodities") return "COMMODITIES";
  
  return "UNKNOWN";
}

// Export enriched symbols
export const enrichedSymbolsGroups = enrichSymbolsWithTradingView(symbolsGroups);
