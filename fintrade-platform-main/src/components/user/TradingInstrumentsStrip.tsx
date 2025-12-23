import React, { memo, useMemo, useState, useEffect, useRef, useCallback } from "react";
import { type SymbolItem, getSymbolPrecision, symbolsGroups } from "../../config/symbols";
import { isMarketClosed } from "../../utils/marketHours";

type Props = {
  instruments: SymbolItem[];
  prices: Record<string, number>;
  selectedSymbol: string;
  onSymbolChange: (symbol: string) => void;
  isDark?: boolean;
  symbolMetadata?: Record<string, { name: string; category: string; spread: number }>;
  onBuyClick?: () => void;
  onSellClick?: () => void;
};

// Chart data constants
const CHART_POINTS_UP = [20, 25, 22, 28, 25, 30, 28, 35, 32, 38, 35, 40];
const CHART_POINTS_DOWN = [80, 75, 72, 70, 68, 65, 62, 60, 58, 55, 52, 50];

// Generate a simple chart line SVG (memoized)
const generateChartSVG = (isUp: boolean, color: string) => {
  const points = isUp ? CHART_POINTS_UP : CHART_POINTS_DOWN;
  const pathData = points.map((y, i) => {
    const x = (i * 100) / (points.length - 1);
    return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');

  return (
    <svg width="40" height="20" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d={pathData} stroke={color} strokeWidth="2" fill="none" />
    </svg>
  );
};

// Crypto logo mapping constant
const CRYPTO_LOGOS_SLUG: Record<string, string> = {
  "BTC": "bitcoin-btc", "ETH": "ethereum-eth", "SOL": "solana-sol",
  "BNB": "bnb-bnb", "ADA": "cardano-ada", "XRP": "xrp-xrp",
  "DOGE": "dogecoin-doge", "AVAX": "avalanche-avax", "LINK": "chainlink-link",
  "TON": "toncoin-ton", "PEPE": "pepe-pepe", "NEAR": "near-protocol-near",
  "ICP": "internet-computer-icp", "DYDX": "dydx-dydx", "RUNE": "thorchain-rune",
  "APT": "aptos-apt", "IMX": "immutable-x-imx", "SAND": "sandbox-sand",
  "LDO": "lido-dao-ldo", "ALGO": "algorand-algo", "ETC": "ethereum-classic-etc",
  "AAVE": "aave-aave", "UNI": "uniswap-uni", "CHZ": "chiliz-chz",
  "EOS": "eos-eos", "LTC": "litecoin-ltc", "XLM": "stellar-xlm",
  "BCH": "bitcoin-cash-bch", "TRX": "tron-trx", "WBTC": "wrapped-bitcoin-wbtc",
  "SUI": "sui-sui", "HBAR": "hedera-hbar", "LEOU": "leo-leo",
  "CRO": "crypto-com-coin-cro", "SHIB": "shiba-inu-shib", "WBT": "whitebit-token-wbt",
  "DAI": "dai-dai", "XMR": "monero-xmr", "LPT": "livepeer-lpt",
  "GALA": "gala-gala", "MANTA": "manta-network-manta", "DYM": "dymension-dym",
  "ALTCOM": "altcoin-alt", "TAO": "bittensor-tao", "CAKE": "pancakeswap-token-cake",
  "ROSE": "oasis-network-rose", "STORJ": "storj-storj", "EGLD": "elrond-egld",
  "CKB": "nervos-network-ckb", "LUNAT": "terra-luna-luna", "AXS": "axie-infinity-axs",
  "BONK": "bonk-bonk", "CRV": "curve-dao-token-crv", "USDC": "usd-coin-usdc"
};

function TradingInstrumentsStrip({
  instruments,
  prices,
  selectedSymbol,
  onSymbolChange,
  isDark = true,
  symbolMetadata = {},
  onBuyClick,
  onSellClick,
}: Props) {
  const [isMobile, setIsMobile] = useState(false);
  // Detect mobile screen
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Memoize color helpers - darker colors in light mode
  const colors = useMemo(() => ({
    GREEN_COLOR: isDark ? "#10b981" : "#065f46",
    RED_COLOR: isDark ? "#ef4444" : "#991b1b",
    GREEN_BG: isDark ? "rgba(16, 185, 129, 0.25)" : "rgba(6, 95, 70, 0.3)",
    RED_BG: isDark ? "rgba(239, 68, 68, 0.25)" : "rgba(153, 27, 27, 0.3)",
    GREEN_BG_NORMAL: isDark ? "rgba(16, 185, 129, 0.1)" : "rgba(6, 95, 70, 0.2)",
    RED_BG_NORMAL: isDark ? "rgba(239, 68, 68, 0.1)" : "rgba(153, 27, 27, 0.2)",
  }), [isDark]);

  // Track previous prices for price change detection
  const previousPricesRef = useRef<Record<string, number>>({});
  const [priceChangeStates, setPriceChangeStates] = useState<Record<string, "up" | "down" | null>>({});

  // Detect price changes and update states
  useEffect(() => {
    const newStates: Record<string, "up" | "down" | null> = {};
    const timerIds: NodeJS.Timeout[] = [];

    instruments.forEach(s => {
      const currentPrice = prices[s.name];
      const previousPrice = previousPricesRef.current[s.name];

      if (currentPrice != null && previousPrice != null && currentPrice !== previousPrice) {
        newStates[s.name] = currentPrice > previousPrice ? "up" : "down";
        previousPricesRef.current[s.name] = currentPrice;
        
        // Auto-clear flash after 1 second
        timerIds.push(setTimeout(() => {
          setPriceChangeStates(prev => {
            const newState = { ...prev };
            delete newState[s.name];
            return newState;
          });
        }, 1000));
      } else if (currentPrice != null && previousPrice === undefined) {
        previousPricesRef.current[s.name] = currentPrice;
      }
    });

    if (Object.keys(newStates).length > 0) {
      setPriceChangeStates(prev => ({ ...prev, ...newStates }));
    }

    return () => {
      timerIds.forEach(timer => clearTimeout(timer));
    };
  }, [prices, instruments]);

  // Memoize category lookup map
  const symbolCategoryMap = useMemo(() => {
    const map: Record<string, string> = {};
    symbolsGroups.forEach(group => {
      group.symbols.forEach(sym => {
        map[sym.name] = group.name;
      });
    });
    return map;
  }, []);

  const getSymbolCategory = useCallback((symbol: string): string => {
    return symbolCategoryMap[symbol] || "Forex";
  }, [symbolCategoryMap]);

  // Calculate maximum width for price boxes per category
  const categoryMaxWidths = useMemo(() => {
    const widths: Record<string, number> = {};
    const categoryGroups: Record<string, SymbolItem[]> = {};

    // Group instruments by category
    instruments.forEach(s => {
      const category = getSymbolCategory(s.name);
      if (!categoryGroups[category]) {
        categoryGroups[category] = [];
      }
      categoryGroups[category].push(s);
    });

    // Calculate max width for each category
    Object.keys(categoryGroups).forEach(categoryName => {
      let maxWidth = 0;
      categoryGroups[categoryName].forEach(s => {
        const price = prices[s.name];
        if (price != null) {
          const precision = getSymbolPrecision(s.name);
          // Use spread from database metadata, fallback to hardcoded calculation if not available
          const metadata = symbolMetadata[s.name];
          const spread = metadata?.spread !== undefined ? metadata.spread : (precision >= 5 ? 0.003 : precision === 3 ? 0.01 : 3);
          const sellStr = (price - spread).toFixed(precision);
          const buyStr = (price + spread).toFixed(precision);
          const currentStr = price.toFixed(precision);
          maxWidth = Math.max(maxWidth, sellStr.length * 8, buyStr.length * 8, currentStr.length * 8);
        }
      });
      widths[categoryName] = Math.max(maxWidth + 24, 80);
    });

    return widths;
  }, [instruments, prices, symbolMetadata, getSymbolCategory]);

  // Track price history for chart direction (keep last 5 prices per symbol)
  const priceHistoryRef = useRef<Record<string, number[]>>({});
  
  useEffect(() => {
    instruments.forEach(s => {
      const price = prices[s.name];
      if (price != null) {
        if (!priceHistoryRef.current[s.name]) {
          priceHistoryRef.current[s.name] = [];
        }
        priceHistoryRef.current[s.name].push(price);
        if (priceHistoryRef.current[s.name].length > 5) {
          priceHistoryRef.current[s.name].shift();
        }
      }
    });
  }, [prices, instruments]);

  const getPriceChange = useCallback((symbol: string, currentPrice: number | null): { percent: string; isUp: boolean; change: number } => {
    const history = priceHistoryRef.current[symbol];
    if (!history || history.length < 2 || currentPrice == null) {
      return { percent: "0.00%", isUp: true, change: 0 };
    }

    const previousPrice = history[history.length - 2];
    const change = currentPrice - previousPrice;
    const percent = ((change / previousPrice) * 100).toFixed(2);
    return {
      percent: `${change >= 0 ? '+' : ''}${percent}%`,
      isUp: change >= 0,
      change: change
    };
  }, []);

  // Memoize grid template columns (Price column removed)
  // Mobile: Make Sell and Buy columns same width (1fr each)
  const gridColumns = useMemo(() => 
    isMobile ? "1.5fr 1fr 1fr" : "1.3fr 0.5fr 0.6fr 0.6fr 0.6fr 0.8fr",
    [isMobile]
  );

  // Memoize current GMT time (update every second)
  const [currentTime, setCurrentTime] = useState(() => {
    const now = new Date();
    return `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}:${String(now.getUTCSeconds()).padStart(2, '0')}`;
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      setCurrentTime(`${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}:${String(now.getUTCSeconds()).padStart(2, '0')}`);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Memoize empty state check
  const showEmptyState = useMemo(() => {
    return instruments.length === 0;
  }, [instruments]);
 
  const isNoAvailableSymbol = useMemo(() => 
    instruments.length === 0,
    [instruments]
  );

  // Handle symbol click
  const handleSymbolClick = useCallback((symbol: string) => {
    onSymbolChange(symbol);
  }, [onSymbolChange]);

  return (
    <div
      className={`${isDark ? "text-white" : "text-gray-900"} flex flex-col overflow-hidden ${isMobile ? "h-full" : "h-[450px] min-h-[450px] max-h-[450px]"}`}
    >
      {/* Header Row - FIXED HEIGHT with enhanced styling */}
      <div
        className={`${isMobile ? "px-2 py-1.5 text-[11px]" : "px-3 py-2 text-xs"} font-bold shrink-0 border-b ${isDark ? "bg-gradient-to-r from-white/8 to-white/3 border-white/10" : "bg-gradient-to-r from-black/5 to-black/3 border-black/10"}`}
      >
        <div
          className="grid items-center gap-2"
          style={{ gridTemplateColumns: gridColumns }}
        >
          <span className={isDark ? "text-white/70" : "text-gray-600"}>
            {isMobile ? "Symbol" : "Instrument"}
          </span>
          {!isMobile && (
            <>
              <span className={`text-center ${isDark ? "text-white/70" : "text-black/70"}`}>Chart</span>
            </>
          )}
          <span className={`text-center ${isDark ? "text-white/70" : "text-black/70"}`}>Sell</span>
          <span className={`text-center ${isDark ? "text-white/70" : "text-black/70"}`}>Buy</span>
          {!isMobile && (
            <>
              <span className={`text-center ${isDark ? "text-white/70" : "text-black/70"}`}>Change</span>
              <span className={`text-center ${isDark ? "text-white/70" : "text-black/70"}`}>Time GMT</span>
            </>
          )}
        </div>
      </div>

      {/* Instruments List - FILLS REMAINING SPACE */}
      <div className="flex-1 min-h-0 flex flex-col relative">
        {showEmptyState ? (
          <div className="flex items-center justify-center h-full text-center px-4">
            <div>
              <div className="text-4xl mb-4">📊</div>
              <div className={isDark ? "text-white/60" : "text-gray-600"}>
                {isNoAvailableSymbol ? "There is no available symbol" : "No results found"}
              </div>
              <div className={`text-xs mt-2 ${isDark ? "text-white/40" : "text-black/40"}`}>
                {isNoAvailableSymbol
                  ? "No symbols are available for this category"
                  : "Try searching with a different term"}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Symbols List - Scrollable with blue scrollbar */}
            <div
              className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden ${isDark ? "scrollbar-dark" : "scrollbar-light"}`}
              style={{
                scrollbarWidth: "thin",
                scrollbarColor: isDark ? "#1CD4F2 rgba(255,255,255,0.1)" : "#1CD4F2 rgba(0,0,0,0.1)",
              }}
            >
                <style>{`
                .scrollbar-dark::-webkit-scrollbar {
                  width: 6px;
                }
                .scrollbar-dark::-webkit-scrollbar-track {
                  background: rgba(255,255,255,0.05);
                  border-radius: 3px;
                }
                .scrollbar-dark::-webkit-scrollbar-thumb {
                  background: #1CD4F2;
                  border-radius: 3px;
                }
                .scrollbar-dark::-webkit-scrollbar-thumb:hover {
                  background: #00D4FF;
                }
                .scrollbar-light::-webkit-scrollbar {
                  width: 6px;
                }
                .scrollbar-light::-webkit-scrollbar-track {
                  background: rgba(0,0,0,0.05);
                  border-radius: 3px;
                }
                .scrollbar-light::-webkit-scrollbar-thumb {
                  background: #1CD4F2;
                  border-radius: 3px;
                }
                .scrollbar-light::-webkit-scrollbar-thumb:hover {
                  background: #00D4FF;
                }
              `}</style>
                {instruments.map((s) => {
                  const price = prices[s.name];
                  const precision = getSymbolPrecision(s.name);
                  // Use spread from database metadata, fallback to hardcoded calculation if not available
                  const metadata = symbolMetadata[s.name];
                  const spread = metadata?.spread !== undefined ? metadata.spread : (precision >= 5 ? 0.003 : precision === 3 ? 0.01 : 3);
                  const hasPrice = price != null && price > 0;
                  const marketClosed = isMarketClosed(s.name); // Check if market is closed (weekend for non-crypto)
                  const current = hasPrice ? price.toFixed(precision) : "—";
                  const buy = hasPrice && !marketClosed ? (price + spread).toFixed(precision) : (marketClosed ? "Closed" : "—");
                  const sell = hasPrice && !marketClosed ? (price - spread).toFixed(precision) : (marketClosed ? "Closed" : "—");
                  const active = selectedSymbol === s.name;
                  const { percent: changePercent, isUp } = getPriceChange(s.name, price);
                  const category = getSymbolCategory(s.name);
                  const priceChangeState = priceChangeStates[s.name];
                  const categoryWidth = categoryMaxWidths[category] || 80;

                  return (
                    <button
                      key={s.name}
                      onClick={() => handleSymbolClick(s.name)}
                      className={`w-full text-left px-3 py-2.5 border-b transition-all duration-200 ${active
                        ? isDark 
                          ? "bg-gradient-to-r from-cyan-500/15 to-blue-500/10 border-cyan-500/30" 
                          : "bg-gradient-to-r from-cyan-500/10 to-blue-500/5 border-cyan-500/40"
                        : isDark
                          ? "hover:bg-white/5 border-white/5"
                          : "hover:bg-black/5 border-black/5"
                        }`}
                    >
                      <div
                        className="grid items-center gap-2 text-xs"
                        style={{ gridTemplateColumns: gridColumns }}
                      >
                        {/* Instrument Name with Logo */}
                        <div className="flex items-center gap-1">
                          {(() => {

                            // Forex: Display two flags side-by-side
                            if (category === "Forex" && s.logo) {
                              const flagUrls = s.logo.split(",");
                              if (flagUrls.length === 2) {
                                let baseUrl = flagUrls[0].trim();
                                let quoteUrl = flagUrls[1].trim();

                                // Convert flagcdn URLs to hatscripts circle-flags URLs
                                // Also handle country codes (just "eu" or "eu,us")
                                const convertToCircleFlag = (urlOrCode: string): string => {
                                  // If it's already a hatscripts URL, use it
                                  if (urlOrCode.includes('hatscripts.github.io')) {
                                    return urlOrCode;
                                  }

                                  // If it's a flagcdn URL, extract country code and convert
                                  if (urlOrCode.includes('flagcdn.com')) {
                                    const match = urlOrCode.match(/([a-z]{2})\.svg$/i);
                                    if (match) {
                                      return `https://hatscripts.github.io/circle-flags/flags/${match[1].toLowerCase()}.svg`;
                                    }
                                  }

                                  // If it's just a country code (e.g., "eu" or "eu.svg")
                                  const code = urlOrCode.replace(/\.svg$/, "").toLowerCase();
                                  if (code.length === 2) {
                                    return `https://hatscripts.github.io/circle-flags/flags/${code}.svg`;
                                  }

                                  // Fallback: return as-is
                                  return urlOrCode;
                                };

                                baseUrl = convertToCircleFlag(baseUrl);
                                quoteUrl = convertToCircleFlag(quoteUrl);

                                return (
                                  <div className={`relative flex items-center ${isMobile ? "w-7 h-3.5" : "w-9 h-[18px]"}`}>
                                    <img
                                      src={baseUrl}
                                      alt="base"
                                      className={`absolute left-0 top-0 rounded-full object-cover ${isMobile ? "w-3.5 h-3.5" : "w-[18px] h-[18px]"} ${isDark ? "border border-white/20" : "border border-black/20"}`}
                                      loading="lazy"
                                      onError={(e) => {
                                        const target = e.target as HTMLImageElement;
                                        target.style.display = 'none';
                                      }}
                                    />
                                    <img
                                      src={quoteUrl}
                                      alt="quote"
                                      className={`absolute rounded-full object-cover ${isMobile ? "left-2.5 w-3.5 h-3.5" : "left-3 w-[18px] h-[18px]"} ${isDark ? "border border-white/20" : "border border-black/20"}`}
                                      loading="lazy"
                                      onError={(e) => {
                                        const target = e.target as HTMLImageElement;
                                        target.style.display = 'none';
                                      }}
                                    />
                                  </div>
                                );
                              }
                            }

                            // Stocks, Crypto, Commodities, Index: Use logo image
                            if (s.logo && s.logo.trim()) {
                              // Stocks: Bigger logos (w-6 h-6 on mobile, w-7 h-7 on desktop)
                              // Other categories: Smaller logos (w-4 h-4 on mobile, w-5 h-5 on desktop)
                              const isStock = category === "Stocks";
                              const logoSize = isStock
                                ? (isMobile ? "w-6 h-6" : "w-7 h-7")
                                : (isMobile ? "w-4 h-4" : "w-5 h-5");

                              return (
                                <img
                                  src={s.logo}
                                  alt={s.displayName}
                                  className={`${logoSize} rounded-full object-contain`}
                                  loading="lazy"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    const symbolName = s.name;
                                    const currentSrc = target.src;
                                    const attempts = Number.parseInt(target.dataset.attempts || "0");

                                    // Only log errors for unexpected failures (not for expected fallbacks)
                                    // Suppress warnings for logos that are expected to fallback

                                    // For Stocks: If Twelve Data logo endpoint failed, show grey dot silently
                                    // Stocks logos now come directly from /api/market/logo/ endpoint (Twelve Data)
                                    // If it fails, there's no fallback - just show grey dot
                                    if (category === "Stocks" && attempts === 0 && currentSrc.includes('/api/market/logo/')) {
                                      target.style.display = 'none';
                                      const parent = target.parentElement;
                                      if (parent && !parent.querySelector('.logo-fallback-dot')) {
                                        const dot = document.createElement('span');
                                        dot.className = `logo-fallback-dot inline-flex h-2.5 w-2.5 rounded-full ${isDark ? "bg-white/70" : "bg-gray-400"}`;
                                        parent.insertBefore(dot, target);
                                      }
                                      return;
                                    }

                                    // For Crypto: Try backend proxy as fallback if self-hosted failed
                                    // Check if it's a self-hosted logo path that failed
                                    if (category === "Crypto" && currentSrc.includes('/crypto/') && attempts === 0) {
                                      const apiUrl = (window as any).__VITE_API_URL__ ||
                                        (import.meta as any).env?.VITE_API_URL ||
                                        ((import.meta as any).env?.DEV ? "http://localhost:5000/api" : "https://daimondrock-ai.com/api");
                                      // Extract symbol from failed path (e.g., "/crypto/bitcoin-btc-logo.png" -> extract "BTC" from filename)
                                      // Match both .png and .svg files
                                      const symbolMatch = currentSrc.match(/\/crypto\/([^\/]+)\.(png|svg)/);
                                      if (symbolMatch) {
                                        // Extract base symbol from filename (e.g., "bitcoin-btc-logo" -> "BTC")
                                        const fileName = symbolMatch[1];
                                        // Try to extract symbol from filename patterns like "bitcoin-btc-logo" or "btc"
                                        let baseSymbol = fileName.toUpperCase();
                                        // If filename contains pattern like "-btc-logo", extract the symbol part
                                        const symbolExtract = fileName.match(/-([a-z]{2,5})-logo$/i);
                                        if (symbolExtract) {
                                          baseSymbol = symbolExtract[1].toUpperCase();
                                        } else if (fileName.length <= 5) {
                                          // If filename is short like "btc", use it directly
                                          baseSymbol = fileName.toUpperCase();
                                        }
                                        // Check if we have a mapping for this crypto
                                        const cryptologosSlug = CRYPTO_LOGOS_SLUG[baseSymbol];

                                        if (cryptologosSlug) {
                                          const slugParts = cryptologosSlug.split("-");
                                          if (slugParts.length >= 2) {
                                            const symbolCode = slugParts[slugParts.length - 1];
                                            const coinName = slugParts.slice(0, -1).join("-");
                                            const backendUrl = `${apiUrl}/market/cryptologo/${coinName}/${symbolCode}`;
                                            target.dataset.attempts = "1";
                                            target.src = backendUrl;
                                            return;
                                          }
                                        }
                                        // Fallback: try with symbol directly (use extracted baseSymbol)
                                        const backendUrl = `${apiUrl}/market/cryptologo/${baseSymbol.toLowerCase()}/${baseSymbol.toLowerCase()}`;
                                        target.dataset.attempts = "1";
                                        target.src = backendUrl;
                                        return;
                                      }
                                    }

                                    // If backend proxy URL also failed, or if it was already a backend URL
                                    if (category === "Crypto" && attempts >= 1 && currentSrc.includes('/api/market/cryptologo/')) {
                                      target.style.display = 'none';
                                      const parent = target.parentElement;
                                      if (parent && !parent.querySelector('.logo-fallback-dot')) {
                                        const dot = document.createElement('span');
                                        dot.className = `logo-fallback-dot inline-flex h-2.5 w-2.5 rounded-full ${isDark ? "bg-white/70" : "bg-gray-400"}`;
                                        parent.insertBefore(dot, target);
                                      }
                                      return;
                                    }

                                    // For Index: If TradingView CDN fails, show grey dot silently
                                    // This is expected for VIX which doesn't have a logo uploaded
                                    if (category === "Index" && attempts === 0 && currentSrc.includes('tradingview.com')) {
                                      target.style.display = 'none';
                                      const parent = target.parentElement;
                                      if (parent && !parent.querySelector('.logo-fallback-dot')) {
                                        const dot = document.createElement('span');
                                        dot.className = `logo-fallback-dot inline-flex h-2.5 w-2.5 rounded-full ${isDark ? "bg-white/70" : "bg-gray-400"}`;
                                        parent.insertBefore(dot, target);
                                      }
                                      return;
                                    }

                                    // For all categories: Show grey dot if logo fails after all retries
                                    if (attempts >= 1) {
                                      target.style.display = 'none';
                                      const parent = target.parentElement;
                                      if (parent && !parent.querySelector('.logo-fallback-dot')) {
                                        const dot = document.createElement('span');
                                        dot.className = `logo-fallback-dot inline-flex h-2.5 w-2.5 rounded-full ${isDark ? "bg-white/70" : "bg-gray-400"}`;
                                        parent.insertBefore(dot, target);
                                      }
                                    }
                                  }}
                                />
                              );
                            }

                            // All other categories: Grey dot
                            return (
                              <span
                                className={`inline-flex h-2.5 w-2.5 rounded-full ${isDark ? "bg-white/70" : "bg-gray-400"
                                  }`}
                              />
                            );
                          })()}
                          <span className={`${isDark ? "text-white/90" : "text-gray-800"} ${isMobile ? "text-[10px]" : "text-xs"}`}>
                            {s.displayName}
                          </span>
                        </div>

                        {/* Chart - Hidden on mobile */}
                        {!isMobile && (
                          <div className="flex items-center justify-center">
                            {hasPrice ? generateChartSVG(isUp, isUp ? colors.GREEN_COLOR : colors.RED_COLOR) : <span className={isDark ? "text-white/50" : "text-black/50"}>—</span>}
                          </div>
                        )}

                        {/* Sell Price - Equal width with Buy on mobile */}
                        <div className="flex items-center justify-center h-full">
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!marketClosed) {
                                handleSymbolClick(s.name);
                                if (onSellClick) onSellClick();
                              }
                            }}
                            className={`px-2 py-2 rounded border transition-all duration-300 text-center font-semibold flex-1 h-full flex items-center justify-center ${marketClosed ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${isMobile ? "text-xs" : "text-sm"}`}
                            style={{
                              color: marketClosed ? (isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)") :
                                priceChangeState === "down" ? colors.RED_COLOR :
                                priceChangeState === "up" ? colors.GREEN_COLOR : colors.RED_COLOR,
                              borderColor: marketClosed ? (isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)") :
                                priceChangeState === "down" ? colors.RED_COLOR :
                                priceChangeState === "up" ? colors.GREEN_COLOR : "#1CD4F2",
                              backgroundColor: marketClosed ? (isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)") :
                                priceChangeState === "down" ? colors.RED_BG :
                                priceChangeState === "up" ? colors.GREEN_BG : colors.RED_BG_NORMAL,
                            }}
                            title={marketClosed ? `Market Closed - Last Friday Price: ${current}` : `Sell ${s.displayName} at ${sell}`}
                          >
                            {sell}
                          </div>
                        </div>

                        {/* Buy Price - Equal width with Sell on mobile */}
                        <div className="flex items-center justify-center h-full">
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!marketClosed) {
                                handleSymbolClick(s.name);
                                if (onBuyClick) onBuyClick();
                              }
                            }}
                            className={`px-2 py-2 rounded border transition-all duration-300 text-center font-semibold flex-1 h-full flex items-center justify-center ${marketClosed ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${isMobile ? "text-xs" : "text-sm"}`}
                            style={{
                              color: marketClosed ? (isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)") :
                                priceChangeState === "up" ? colors.GREEN_COLOR :
                                priceChangeState === "down" ? colors.RED_COLOR : colors.GREEN_COLOR,
                              borderColor: marketClosed ? (isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)") :
                                priceChangeState === "up" ? colors.GREEN_COLOR :
                                priceChangeState === "down" ? colors.RED_COLOR : "#1CD4F2",
                              backgroundColor: marketClosed ? (isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)") :
                                priceChangeState === "up" ? colors.GREEN_BG :
                                priceChangeState === "down" ? colors.RED_BG : colors.GREEN_BG_NORMAL,
                              width: isMobile ? "100%" : `${categoryWidth}px`,
                              minWidth: isMobile ? "60px" : `${categoryWidth}px`,
                            }}
                            title={marketClosed ? `Market Closed - Last Friday Price: ${current}` : `Buy ${s.displayName} at ${buy}`}
                          >
                            {buy}
                          </div>
                        </div>

                        {/* Change - Hidden on mobile */}
                        {!isMobile && (
                          <>
                            <span
                              className="text-center"
                              style={{ color: isUp ? colors.GREEN_COLOR : colors.RED_COLOR }}
                            >
                              {changePercent}
                            </span>
                            {/* Time GMT */}
                            <span className={`text-center ${isDark ? "text-white/60" : "text-black/60"}`}>
                              {currentTime}
                            </span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default memo(TradingInstrumentsStrip);
