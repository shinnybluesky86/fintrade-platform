export const ALLTICK_SYMBOL_MAP: Record<string, string> = {
  // Forex
  "EUR/USD": "EURUSD",
  "GBP/USD": "GBPUSD",
  "USD/JPY": "USDJPY",
  "USD/CHF": "USDCHF",
  "USD/CAD": "USDCAD",
  "EUR/JPY": "EURJPY",
  "GBP/JPY": "GBPJPY",
  "AUD/USD": "AUDUSD",
  "NZD/USD": "NZDUSD",
  "EUR/GBP": "EURGBP",
  "EUR/CHF": "EURCHF",
  "AUD/JPY": "AUDJPY",
  "CAD/JPY": "CADJPY",
  "USD/SGD": "USDSGD",
  "USD/HKD": "USDHKD",
  "USD/MXN": "USDMXN",
  "USD/ZAR": "USDZAR",
  "USD/TRY": "USDTRY",
  "USD/DKK": "USDDKK",
  "USD/SEK": "USDSEK",
  "EUR/PLN": "EURPLN",
  "NZD/CAD": "NZDCAD",
  "GBP/CAD": "GBPCAD",
  "EUR/NOK": "EURNOK",
  "AUD/CHF": "AUDCHF",
  "GBP/CHF": "GBPCHF",
  "EUR/CAD": "EURCAD",
  "EUR/AUD": "EURAUD",
  "NZD/JPY": "NZDJPY",
  "AUD/CAD": "AUDCAD",
  "CAD/CHF": "CADCHF",
  "GBP/NZD": "GBPNZD",
  "EUR/NZD": "EURNZD",
  "EUR/DKK": "EURDKK",
  "NZD/CHF": "NZDCHF",
  "EUR/HUF": "EURHUF",
  "CHF/JPY": "CHFJPY",
  "AUD/NZD": "AUDNZD",
  "GBP/AUD": "GBPAUD",

  // Commodities
  "XAU/USD": "XAUUSD",
  "GOLD": "XAUUSD",
  "XAG/USD": "XAGUSD",
  "WTI/USD": "WTI",
  "XBR/USD": "XBRUSD",
  "NG/USD": "NG",
  "XG/USD": "HG",
  "XPT/USD": "XPTUSD",

  // Indices
  "US30": "US30",
  "SP500": "SP500",
  "NAS100": "NAS100",
  "DAX40": "DAX40",
  "FTSE100": "FTSE100",
  "JPN225": "JPN225",
};

export function toAllTickSymbol(symbol: string): string | null {
  const s = symbol.trim();
  return ALLTICK_SYMBOL_MAP[s] ?? null;
}

const REVERSE: Record<string, string> = Object.entries(ALLTICK_SYMBOL_MAP).reduce((acc, [k, v]) => {
  acc[v] = k;
  return acc;
}, {} as Record<string, string>);

export function fromAllTickSymbol(code: string): string | null {
  const c = code.trim().toUpperCase();
  return REVERSE[c] ?? null;
}
