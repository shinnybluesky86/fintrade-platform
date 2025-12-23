/**
 * Symbol Logo Service
 * Provides logos for all symbol types using appropriate APIs/CDNs
 */

// Currency to flag code mapping (ISO 3166-1 alpha-2)
const CURRENCY_TO_FLAG: Record<string, string> = {
  EUR: "eu",      // European Union
  USD: "us",      // United States
  GBP: "gb",      // United Kingdom
  JPY: "jp",      // Japan
  CHF: "ch",      // Switzerland
  AUD: "au",      // Australia
  CAD: "ca",      // Canada
  NZD: "nz",      // New Zealand
  SGD: "sg",      // Singapore
  HKD: "hk",      // Hong Kong
  MXN: "mx",      // Mexico
  ZAR: "za",      // South Africa
  TRY: "tr",      // Turkey
  AED: "ae",      // United Arab Emirates
  SAR: "sa",      // Saudi Arabia
  GHS: "gh",      // Ghana
  DKK: "dk",      // Denmark
  SEK: "se",      // Sweden
  PLN: "pl",      // Poland
  NOK: "no",      // Norway
  HUF: "hu",      // Hungary
};

// Stock ticker to company domain mapping (for Brandfetch/Logo.dev)
const STOCK_TO_DOMAIN: Record<string, string> = {
  AAPL: "apple.com",
  MSFT: "microsoft.com",
  GOOGL: "google.com",
  AMZN: "amazon.com",
  TSLA: "tesla.com",
  META: "meta.com",
  NFLX: "netflix.com",
  NVDA: "nvidia.com",
  AMD: "amd.com",
  INTC: "intel.com",
  PYPL: "paypal.com",
  WMT: "walmart.com",
  V: "visa.com",
  MA: "mastercard.com",
  BABA: "alibaba.com",
  AMC: "amctheatres.com",
  T: "att.com",
  BLK: "blackrock.com",
  CAT: "caterpillar.com",
  C: "citigroup.com",
  GME: "gamestop.com",
  CRM: "salesforce.com",
  DIS: "disney.com",
  SHOP: "shopify.com",
  DELL: "dell.com",
  BA: "boeing.com",
  XOM: "exxonmobil.com",
  ZM: "zoom.us",
  ADBE: "adobe.com",
  ABNB: "airbnb.com",
  COKE: "coca-cola.com",
  CSCO: "cisco.com",
  MU: "micron.com",
  SMCI: "supermicro.com",
  COIN: "coinbase.com",
  DJT: "trump.com", // Note: May need adjustment
  HOOD: "robinhood.com",
  QCOM: "qualcomm.com",
  EBAY: "ebay.com",
  IBM: "ibm.com",
  HSBC: "hsbc.com",
  MCD: "mcdonalds.com",
  SNAP: "snapchat.com",
  NCB: "ncbsaudi.com", // National Commercial Bank - adjust if needed
};

// Index to brand domain mapping
const INDEX_TO_DOMAIN: Record<string, string> = {
  "I:DJI": "dowjones.com",
  "I:NDX": "nasdaq.com",
  "I:SPX": "spglobal.com",
  "I:RUT": "ftserussell.com",
  "I:VIX": "cboe.com",
};

// Crypto to CoinGecko ID mapping (common ones)
const CRYPTO_TO_COINGECKO: Record<string, string> = {
  "BTC/USD": "bitcoin",
  "ETH/USD": "ethereum",
  "LTC/USD": "litecoin",
  "XRP/USD": "ripple",
  "BNB/USD": "binancecoin",
  "SOL/USD": "solana",
  "USDC/USD": "usd-coin",
  "ADA/USD": "cardano",
  "DOGE/USD": "dogecoin",
  "DOT/USD": "polkadot",
  "TRX/USD": "tron",
  "AVAX/USD": "avalanche-2",
  "WBTC/USD": "wrapped-bitcoin",
  "LINK/USD": "chainlink",
  "SUI/USD": "sui",
  "XLM/USD": "stellar",
  "BCH/USD": "bitcoin-cash",
  "HBAR/USD": "hedera-hashgraph",
  "LEOu/USD": "leo-token",
  "TON/USD": "the-open-network",
  "CRO/USD": "crypto-com-chain",
  "SHIB/USD": "shiba-inu",
  "WBT/USDT": "whitebit",
  "DAI/USD": "dai",
  "XMR/USD": "monero",
  "AAVE/USD": "aave",
  "PEPE/USD": "pepe",
  "NEAR/USD": "near",
  "LPT/USD": "livepeer",
  "ICP/USD": "internet-computer",
  "DYDX/USD": "dydx-chain",
  "RUNE/USD": "thorchain",
  "APT/USD": "aptos",
  "GALA/USD": "gala",
  "MANTA/USD": "manta-network",
  "DYM/USD": "dymension",
  "UNI/USD": "uniswap",
  "ALTCOM/USD": "altlayer",
  "IMX/USD": "immutable-x",
  "SAND/USD": "the-sandbox",
  "LDO/USD": "lido-dao",
  "TAO/USD": "bittensor",
  "CAKE/USD": "pancakeswap-token",
  "ALGO/USD": "algorand",
  "CHZ/USD": "chiliz",
  "ETC/USD": "ethereum-classic",
  "ROSE/USD": "oasis-network",
  "STORJ/USD": "storj",
  "EGLD/USD": "elrond-erd-2",
  "CKB/USD": "nervos-network",
  "LUNAt/USD": "terra-luna-2",
  "AXS/USD": "axie-infinity",
  "BONK/USDT": "bonk",
  "CRV/USD": "curve-dao-token",
  "EOS/AUD": "eos",
};

// Commodity icon slug mapping (for self-hosted CDN)
const COMMODITY_TO_SLUG: Record<string, string> = {
  "XAU/USD": "gold",
  "XAG/USD": "silver",
  "XBR/USD": "oil-drum",
  "WTI/USD": "crude",
  "W_1": "wheat-sack",
  "NG/USD": "flame",
  "XG/USD": "copper",
  "KC1": "coffee-beans",
  "LMAHDS03": "aluminum",
  "XPT/USD": "platinum",
  "CT1": "cotton",
  "SB1": "sugar-cube",
  "CORN": "corn",
};

// Brandfetch API - You'll need to get a CLIENT_ID from brandfetch.com
const BRANDFETCH_CLIENT_ID = (import.meta as any).env?.VITE_BRANDFETCH_CLIENT_ID || "";

/**
 * Get logo(s) for a symbol based on its category
 * Returns logos for all categories (temporarily restored for testing)
 */
export function getSymbolLogo(symbol: string, category: string): string[] | string | null {
  switch (category) {
    case "Stocks":
      return getStockLogo(symbol);
    
    case "Forex":
      // Return country codes for Forex flags
      return getForexFlags(symbol);
    
    case "Index":
      return getIndexLogo(symbol);
    
    case "Commodities":
      return getCommodityLogo(symbol);
    
    case "Crypto":
      return getCryptoLogo(symbol);
    
    default:
      return null;
  }
}

/**
 * Get country codes for Forex pairs (for react-circle-flags)
 * Returns array of country codes [baseCountry, quoteCountry]
 */
function getForexFlags(symbol: string): string[] {
  const parts = symbol.split("/");
  if (parts.length !== 2) return [];
  
  const [base, quote] = parts;
  const baseFlag = CURRENCY_TO_FLAG[base] || base.toLowerCase();
  const quoteFlag = CURRENCY_TO_FLAG[quote] || quote.toLowerCase();
  
  // Return country codes for CircleFlag component
  return [baseFlag, quoteFlag];
}

/**
 * Get TradingView logo URL (fallback option)
 */
function getTradingViewLogoSymbol(symbol: string): string {
  const cleanSymbol = symbol
    .replace(/[:\/]/g, '-')
    .replace(/\s+/g, '-')
    .toUpperCase();
  return `https://s3-symbol-logo.tradingview.com/${cleanSymbol}.svg`;
}

/**
 * Index symbol to file name mapping
 * Maps index symbols to their actual file names in public/index/
 */
const INDEX_TO_FILENAME: Record<string, string> = {
  "I:DJI": "dow-jones-seeklogo.png",
  "I:NDX": "Nasdaq_idx2-KjaR2_1.png",
  "I:RUT": "idxYsK68JY_logos.png",
  "I:SPX": "idsCRRSxoX_1762355464816.png",
  // VIX doesn't have a logo yet, will fallback to TradingView CDN
};

/**
 * Get index logo - Returns self-hosted path first, then TradingView CDN fallback
 */
function getIndexLogo(symbol: string): string | null {
  // Check if we have a self-hosted logo
  const fileName = INDEX_TO_FILENAME[symbol];
  if (fileName) {
    return `/index/${fileName}`;
  }
  
  // Fallback to TradingView CDN for symbols without self-hosted logos (e.g., VIX)
  const cleanSymbol = symbol.replace("I:", "").toLowerCase();
  return `https://s3-symbol-logo.tradingview.com/indices/${cleanSymbol}.svg`;
}

/**
 * Get commodity logo - Returns self-hosted path (PNG files)
 */
function getCommodityLogo(symbol: string): string | null {
  const slug = COMMODITY_TO_SLUG[symbol];
  if (!slug) return null;
  return `/commodities/${slug}.png`;
}

/**
 * Get stock logo - Use Twelve Data API via backend proxy
 * Primary source: Twelve Data logo API (via backend proxy)
 */
function getStockLogo(symbol: string): string | null {
  // Use Twelve Data logo API via backend proxy (primary source)
  const apiUrl = (import.meta as any).env?.VITE_API_URL || 
    (import.meta as any).env?.DEV ? "http://localhost:5000/api" : "https://daimondrock-ai.com/api";
  const backendLogo = `${apiUrl}/market/logo/${encodeURIComponent(symbol)}`;
  
  // Return backend proxy URL (Twelve Data logo API)
  return backendLogo;
}

/**
 * Crypto symbol to CryptoLogos mapping
 * Maps to: {coin-name}-{symbol} format for cryptologos.cc
 */
const CRYPTO_TO_CRYPTOLOGOS: Record<string, string> = {
  "BTC": "bitcoin-btc",
  "ETH": "ethereum-eth",
  "SOL": "solana-sol",
  "BNB": "bnb-bnb",
  "ADA": "cardano-ada",
  "XRP": "xrp-xrp",
  "DOGE": "dogecoin-doge",
  "AVAX": "avalanche-avax",
  "LINK": "chainlink-link",
  "TON": "toncoin-ton",
  "PEPE": "pepe-pepe",
  "NEAR": "near-protocol-near",
  "ICP": "internet-computer-icp",
  "DYDX": "dydx-dydx",
  "RUNE": "thorchain-rune",
  "APT": "aptos-apt",
  "IMX": "immutable-x-imx",
  "SAND": "sandbox-sand",
  "LDO": "lido-dao-ldo",
  "ALGO": "algorand-algo",
  "ETC": "ethereum-classic-etc",
  "AAVE": "aave-aave",
  "UNI": "uniswap-uni",
  "CHZ": "chiliz-chz",
  "EOS": "eos-eos",
  "LTC": "litecoin-ltc",
  "XLM": "stellar-xlm",
  "BCH": "bitcoin-cash-bch",
  "TRX": "tron-trx",
  "WBTC": "wrapped-bitcoin-wbtc",
  "SUI": "sui-sui",
  "HBAR": "hedera-hbar",
  "LEOu": "leo-leo",
  "CRO": "crypto-com-coin-cro",
  "SHIB": "shiba-inu-shib",
  "WBT": "whitebit-token-wbt",
  "DAI": "dai-dai",
  "XMR": "monero-xmr",
  "LPT": "livepeer-lpt",
  "GALA": "gala-gala",
  "MANTA": "manta-network-manta",
  "DYM": "dymension-dym",
  "ALTCOM": "altcoin-alt",
  "TAO": "bittensor-tao",
  "CAKE": "pancakeswap-token-cake",
  "ROSE": "oasis-network-rose",
  "STORJ": "storj-storj",
  "EGLD": "elrond-egld",
  "CKB": "nervos-network-ckb",
  "LUNAt": "terra-luna-luna",
  "AXS": "axie-infinity-axs",
  "BONK": "bonk-bonk",
  "CRV": "curve-dao-token-crv",
  "USDC": "usd-coin-usdc",
};

/**
 * Crypto symbol to file name mapping
 * Maps crypto symbols to their actual file names in public/crypto/
 * File names match cryptologos.cc format: {coin-name}-{symbol}-logo.png
 */
const CRYPTO_FILE_NAMES: Record<string, string> = {
  "BTC": "bitcoin-btc-logo.png",
  "ETH": "ethereum-eth-logo.png",
  "LTC": "litecoin-ltc-logo.png",
  "XRP": "xrp-xrp-logo.png",
  "BNB": "bnb-bnb-logo.png",
  "SOL": "solana-sol-logo.png",
  "USDC": "usd-coin-usdc-logo.png",
  "ADA": "cardano-ada-logo.png",
  "DOT": "polkadot-new-dot-logo.png",
  "CRV": "curve-dao-token-crv-logo.png",
  "AXS": "axie-infinity-axs-logo.png",
  "CKB": "nervos-network-ckb-logo.png",
  "ETC": "ethereum-classic-etc-logo.png",
  "ALGO": "algorand-algo-logo.png",
  "TAO": "bittensor-tao-logo.png",
  "LDO": "lido-dao-ldo-logo.png",
  "IMX": "immutable-x-imx-logo.png",
  "UNI": "uniswap-uni-logo.png",
  "APT": "aptos-apt-logo.png",
  "ICP": "internet-computer-icp-logo.png",
  "LPT": "livepeer-lpt-logo.png",
  "NEAR": "near-protocol-near-logo.png",
  "AAVE": "aave-aave-logo.png",
  "XMR": "monero-xmr-logo.png",
  "DAI": "multi-collateral-dai-dai-logo.png",
  "CRO": "cronos-cro-logo.png",
  "TON": "toncoin-ton-logo.png",
  "BCH": "bitcoin-cash-bch-logo.png",
  "XLM": "stellar-xlm-logo.png",
  "LINK": "chainlink-link-logo.png",
  "AVAX": "avalanche-avax-logo.png",
  "TRX": "tron-trx-logo.png",
  "DOGE": "dogecoin-doge-logo.png",
  "CHZ": "chiliz-chz-logo.png",
  "EOS": "eos-eos-logo.png",
  // Add more mappings as needed for other cryptos
};

/**
 * Get crypto logo - Returns self-hosted path first, then backend proxy fallback
 * Self-hosted: /crypto/{filename} (e.g., /crypto/bitcoin-btc-logo.png)
 * Backend proxy: /api/market/cryptologo/{coinName}/{symbol} (bypasses Cloudflare)
 */
function getCryptoLogo(symbol: string): string | null {
  // Extract base currency from pair (e.g., "BTC/USD" -> "BTC")
  const parts = symbol.split("/");
  if (parts.length === 0) return null;
  
  const base = parts[0].toUpperCase();
  
  // Check if we have a specific file name mapping
  const fileName = CRYPTO_FILE_NAMES[base];
  if (fileName) {
    return `/crypto/${fileName}`;
  }
  
  // Fallback: try .png first, then .svg
  const fallbackFileName = `${base.toLowerCase()}.png`;
  return `/crypto/${fallbackFileName}`;
}

/**
 * Get default flag (for fallback)
 */
function getDefaultFlag(): string {
  // Use backend proxy for default flag too
  const apiUrl = (import.meta as any).env?.VITE_API_URL || 
    (import.meta as any).env?.DEV ? "http://localhost:5000/api" : "https://daimondrock-ai.com/api";
  return `${apiUrl}/market/flag/us`;
}

/**
 * Legacy function for backward compatibility
 * Returns TradingView logo format or new logo system
 * Only returns logos for Stocks - all other categories return TradingView CDN fallback
 */
export function getTradingViewLogo(symbol: string, category?: string): string {
  // Only return logo for Stocks
  if (category === "Stocks") {
    const logo = getSymbolLogo(symbol, category);
    if (typeof logo === "string" && logo.length > 0) {
      return logo;
    }
  }
  
  // For all other categories, return TradingView CDN format (will likely fail, but maintains compatibility)
  const cleanSymbol = symbol
    .replace(/[:\/]/g, '-')
    .replace(/\s+/g, '-')
    .toUpperCase();
  
  return `https://s3-symbol-logo.tradingview.com/${cleanSymbol}.svg`;
}

