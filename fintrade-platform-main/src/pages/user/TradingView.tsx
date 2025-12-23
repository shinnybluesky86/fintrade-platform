import type React from "react";
import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import TradingViewWidget from "@/components/user/tradingviewwidget";
import MarketOverviewWidget from "@/components/user/tradingviewleft";
import RightPanel from "@/components/user/tradingviewright";
import OrdersTable from "@/components/user/orderstable";
import { getSymbolPrecision } from "@/config/symbols";
import { marketConnector } from "@/services/marketConnector";
import { api, isCanceledError } from "@/services/api";
import { isMarketClosed } from "@/utils/marketHours";
import { getCachedPrices, setCachedPrices, prewarmCache } from "@/services/priceCache";

type WithIsDark<P = {}> = P & { isDark?: boolean };

const MarketOverviewWithTheme = MarketOverviewWidget as React.ComponentType<
  WithIsDark<{
    selectedSymbol: string;
    onSymbolChange: (s: string) => void;
    onPriceChange: (buy: string | null, sell: string | null) => void;
    prices?: Record<string, number>;
    symbols?: string[];
    symbolMetadata?: Record<string, { name: string; category: string; spread: number }>;
    selectedCategory?: string;
    onCategoryChange?: (category: string) => void;
    isCategoryLoading?: boolean;
    onBuyClick?: () => void;
    onSellClick?: () => void;
  }>
>;
const TradingViewWithTheme = TradingViewWidget as React.ComponentType<
  WithIsDark<{ symbol: string; interval?: string; onSymbolChange?: (symbol: string) => void; currentPrice?: number | null }>
>;
const RightPanelWithTheme = RightPanel as React.ComponentType<
  WithIsDark<{ buyPrice: string | null; sellPrice: string | null; selectedSymbol: string; onPanelOpen?: () => void }>
>;
const OrdersTableWithTheme = OrdersTable as React.ComponentType<
  WithIsDark<Record<string, unknown>>
>;

const TradePage: React.FC = () => {
  const [symbol, setSymbol] = useState("EUR/USD");
  const [buyPrice, setBuyPrice] = useState<string | null>(null);
  const [sellPrice, setSellPrice] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("Forex");
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [symbolMetadata, setSymbolMetadata] = useState<Record<string, { name: string; category: string; spread: number }>>({});
  const [symbols, setSymbols] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false); // Start as false, set to true only when fetching
  const [isCategoryLoading, setIsCategoryLoading] = useState<boolean>(false);
  const [isChartReady, setIsChartReady] = useState<boolean>(false); // Lazy load chart
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : false
  );
  const [isMobile, setIsMobile] = useState(false);
  const [showRightPanel, setShowRightPanel] = useState(false);
  const prevCategoryRef = useRef<string | null>(null);

  // Combined initialization effect
  useEffect(() => {
    if (typeof document === "undefined") return;
    // Theme detection
    const el = document.documentElement;
    const updateTheme = () => setIsDark(el.classList.contains("dark"));
    updateTheme();
    const themeObserver = new MutationObserver(updateTheme);
    themeObserver.observe(el, { attributes: true, attributeFilter: ["class"] });
    // Mobile detection
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => {
      themeObserver.disconnect();
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  // Fetch symbols and prices when component mounts or category changes
  useEffect(() => {
    let isMounted = true;
    
    const fetchSymbols = async () => {
      if (!isMounted) return;
      
      try {
        setIsCategoryLoading(true);
        
        // First, fetch the list of symbols for the selected category
        const response = await api.get(`/market/symbols?category=${selectedCategory}&enabled=true`);
        
        if (isMounted && response.data?.success && Array.isArray(response.data.data)) {
          const symbolData = response.data.data;
          const symbolList = symbolData.map(s => s.symbol);
          const metadata: Record<string, { name: string; category: string; spread: number }> = {};
          
          // Process symbol metadata
          symbolData.forEach(symbol => {
            metadata[symbol.symbol] = {
              name: symbol.name,
              category: symbol.category,
              spread: symbol.spread || 0.0001
            };
          });
          
          // Update state with the new symbols and metadata
          setSymbols(symbolList);
          setSymbolMetadata(metadata);
          
          // If we have symbols, set the first one as selected if none is selected
          if (symbolList.length > 0 && (!symbol || !symbolList.includes(symbol))) {
            setSymbol(symbolList[0]);
          } else if (symbolList.length > 0) {
            // Ensure the current symbol is in the list
            setSymbol(symbol);
          }
          
          // Initialize market connector for real-time updates
          await marketConnector.setActiveSymbol(symbol || symbolList[0], selectedCategory);
          
          // Subscribe to price updates
          marketConnector.subscribeToPrices((newPrices) => {
            if (isMounted) {
              setPrices(prev => ({
                ...prev,
                ...newPrices
              }));
              
              // Update buy/sell prices for the current symbol
              const currentSymbol = symbol || symbolList[0];
              if (newPrices[currentSymbol] !== undefined) {
                const spread = metadata[currentSymbol]?.spread || 0.0001;
                setBuyPrice((newPrices[currentSymbol] * (1 + spread / 2)).toFixed(5));
                setSellPrice((newPrices[currentSymbol] * (1 - spread / 2)).toFixed(5));
              }
            }
          });
          
          // Update cache with the new data
          const pricesResponse = await api.get(`/market/prices?symbols=${symbolList.join(',')}`);
          if (isMounted && pricesResponse.data?.prices) {
            const rawPrices = pricesResponse.data.prices || {};
            const transformedPrices: Record<string, number> = {};
            Object.keys(rawPrices).forEach((sym) => {
              const val = rawPrices[sym];
              transformedPrices[sym] =
                typeof val === "number"
                  ? val
                  : val && typeof val === "object" && "price" in val
                  ? (val as { price: number }).price
                  : 0;
            });
            setPrices(transformedPrices);
            setCachedPrices(selectedCategory, transformedPrices, metadata, symbolList);
          }
          
          // Mark chart as ready
          setIsChartReady(true);
        }
      } catch (error) {
        if (isMounted) {
          console.error('Error fetching symbols:', error);
          // Fallback to default symbols if API fails
          const defaultSymbols = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CAD'];
          setSymbols(defaultSymbols);
          
          const defaultMetadata: Record<string, { name: string; category: string; spread: number }> = {};
          defaultSymbols.forEach(sym => {
            defaultMetadata[sym] = {
              name: sym,
              category: selectedCategory,
              spread: 0.0001
            };
          });
          setSymbolMetadata(defaultMetadata);
          setIsChartReady(true);
        }
      } finally {
        if (isMounted) {
          setIsCategoryLoading(false);
          setIsLoading(false);
        }
      }
    };

    // Check cache first (instant return if available)
    const cachedData = getCachedPrices(selectedCategory);
    if (cachedData) {
      // Use cached data immediately (no API call)
      setSymbolMetadata(cachedData.symbolMetadata);
      setSymbols(cachedData.symbols);
      setPrices(cachedData.prices || {});
      setIsCategoryLoading(false);
      setIsLoading(false);
      setIsChartReady(true);
      
      // Still fetch fresh data in the background
      fetchSymbols().catch(console.error);
    } else {
      // No cache, fetch fresh data
      fetchSymbols().catch(console.error);
    }
    
    // Cleanup function
    return () => {
      isMounted = false;
      // No need to explicitly unsubscribe as setActiveSymbol will handle cleanup
    };
  }, [selectedCategory]);

  // Pre-warm cache for all categories on mount (background, non-blocking)
  useEffect(() => {
    const categories = ["Forex", "Crypto", "Commodities", "Indices", "Stocks"];
    
    // Don't prewarm if already cached
    const alreadyCached = categories.filter(cat => getCachedPrices(cat)).length;
    if (alreadyCached === categories.length) {
      return; // All categories already cached
    }

    prewarmCache(categories, async (category) => {
      const response = await api.get("/market/prices", {
        params: { category }
      });
      
      // Transform format for compatibility
      const pricesData = response.data.prices || {};
      const transformedPrices: Record<string, number> = {};
      Object.keys(pricesData).forEach(symbol => {
        if (pricesData[symbol]?.price != null) {
          transformedPrices[symbol] = pricesData[symbol].price;
        }
      });

      return {
        prices: transformedPrices,
        symbolMetadata: response.data.symbols || {},
        symbols: Object.keys(pricesData)
      };
    }).catch(error => {
      // Silently fail - this is just a background optimization
      if (import.meta.env.DEV) {
        console.log('Background cache prewarm failed:', error.message);
      }
    });
  }, []);

  // Subscribe to price updates from marketConnector to keep prices in sync
  // This ensures both the chart and symbol list use the same price source
  useEffect(() => {
    // Initialize marketConnector with current symbol and category
    marketConnector.setActiveSymbol(symbol, selectedCategory);

    // Subscribe to price updates - this will keep the prices state updated
    // and both the chart (via currentPrice prop) and symbol list (via prices prop) will stay in sync
    // Merge WebSocket updates with existing prices (don't overwrite, just update)
    const unsubscribe = marketConnector.subscribeToPrices((priceMap) => {
      if (import.meta.env.DEV) {
        console.log('🔄 [TradingView] Price update received with', Object.keys(priceMap).length, 'prices');
      }
      setPrices((prevPrices) => ({ ...prevPrices, ...priceMap }));
    });

    return () => {
      unsubscribe();
    };
  }, [symbol, selectedCategory]);

  // Update buy/sell prices when symbol or prices change
  useEffect(() => {
    const selectedPrice = prices[symbol];
    const marketClosed = isMarketClosed(symbol);
    
    if (selectedPrice && selectedPrice > 0) {
      const precision = getSymbolPrecision(symbol);
      // Use spread from database metadata, fallback to hardcoded calculation if not available
      const metadata = symbolMetadata[symbol];
      const spread = metadata?.spread !== undefined ? metadata.spread : (precision >= 5 ? 0.003 : precision === 3 ? 0.01 : 3);
      
      // On weekends, show "Closed" for non-crypto symbols, but still show the last Friday price
      if (marketClosed) {
        setBuyPrice("Closed");
        setSellPrice("Closed");
      } else {
        setBuyPrice((selectedPrice + spread).toFixed(precision));
        setSellPrice((selectedPrice - spread).toFixed(precision));
      }
    } else {
      setBuyPrice(null);
      setSellPrice(null);
    }
  }, [symbol, prices, symbolMetadata]);

  // Handle category change with optimistic update
  // Update category immediately for instant UI feedback
  const handleCategoryChange = useCallback((category: string) => {
    // Set loading state immediately when category changes (before API call)
    setIsCategoryLoading(true);
    // Optimistic update: change category immediately for instant visual feedback
    setSelectedCategory(category);
    // Clear symbol temporarily to avoid showing wrong symbol from previous category
    // It will be auto-selected when new category data loads
    setSymbol("");
  }, []);

  // Memoize price change handler
  const handlePriceChange = useCallback((buy: string | null, sell: string | null) => {
    setBuyPrice(buy);
    setSellPrice(sell);
  }, []);

  // Debug Render
  console.log('🖼️ [TradingView] Re-render. Prices count:', Object.keys(prices || {}).length);

  return (
    <div className={`flex flex-col min-h-[calc(100vh-56px)] ${isDark ? "bg-[#0B1220]" : "bg-white"}`}>
      {/* Responsive layout - Mobile or Desktop */}
      {isMobile ? (
        /* Mobile Layout - Optimized: Larger symbols, compact chart, spacious trading panel */
        <div className="flex flex-col h-[calc(100vh-56px)] gap-2 px-2 pt-2 pb-2">
          {/* Instruments List - Taller to show more symbols + categories */}
          <div className={`rounded-lg overflow-hidden w-full h-[400px] shrink-0 shadow-lg ${isDark ? "bg-[#0E1626]" : "bg-white"}`}>
            <MarketOverviewWithTheme
              isDark={isDark}
              selectedSymbol={symbol}
              onSymbolChange={setSymbol}
              onPriceChange={handlePriceChange}
              prices={prices}
              symbols={symbols}
              symbolMetadata={symbolMetadata}
              selectedCategory={selectedCategory}
              onCategoryChange={handleCategoryChange}
              isCategoryLoading={isLoading || isCategoryLoading}
              onBuyClick={() => {
                setShowRightPanel(true);
                setTimeout(() => {
                  const panel = document.querySelector('[data-trading-panel]');
                  if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'end' });
                }, 50);
              }}
              onSellClick={() => {
                setShowRightPanel(true);
                setTimeout(() => {
                  const panel = document.querySelector('[data-trading-panel]');
                  if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'end' });
                }, 50);
              }}
            />
          </div>

          {/* Chart Section - Compact fixed size */}
          <div className={`rounded-lg overflow-hidden w-full h-[250px] shrink-0 shadow-lg ${isDark ? "bg-[#0E1626]" : "bg-white"}`}>
            {isChartReady ? (
              <TradingViewWithTheme
                isDark={isDark}
                symbol={symbol}
                interval="1"
                onSymbolChange={setSymbol}
                currentPrice={prices[symbol] || null}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="animate-pulse text-gray-500">
                  <div className="w-32 h-8 bg-gray-700 rounded mb-4"></div>
                  <div className="w-64 h-4 bg-gray-700 rounded"></div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Section: Trading Panel + Orders (Spacious on mobile) */}
          <div data-trading-panel className={`rounded-lg overflow-hidden w-full h-[300px] shrink-0 flex flex-col shadow-lg border ${isDark ? "bg-[#0E1626] border-white/10" : "bg-white border-black/10"}`}>
            {/* Tab selector - Enhanced */}
            <div className={`flex gap-0.5 px-2 pt-2 pb-1 shrink-0 ${isDark ? "bg-white/5" : "bg-black/3"}`}>
              <button
                onClick={() => setShowRightPanel(true)}
                className={`px-4 py-2.5 text-sm font-bold rounded-lg transition-all duration-300 ${showRightPanel 
                  ? (isDark ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/40" : "bg-cyan-500/15 text-cyan-600 border border-cyan-500/50") 
                  : (isDark ? "text-white/60 hover:text-white/80" : "text-black/60 hover:text-black/80")}`}
              >
                💰 Trade
              </button>
              <button
                onClick={() => setShowRightPanel(false)}
                className={`px-4 py-2.5 text-sm font-bold rounded-lg transition-all duration-300 ${!showRightPanel 
                  ? (isDark ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/40" : "bg-cyan-500/15 text-cyan-600 border border-cyan-500/50") 
                  : (isDark ? "text-white/60 hover:text-white/80" : "text-black/60 hover:text-black/80")}`}
              >
                📊 Orders
              </button>
            </div>
            
            {/* Content - scrollable */}
            <div className="flex-1 min-h-0 overflow-y-auto">
              {showRightPanel ? (
                <RightPanelWithTheme
                  isDark={isDark}
                  buyPrice={buyPrice}
                  sellPrice={sellPrice}
                  selectedSymbol={symbol}
                />
              ) : (
                <OrdersTableWithTheme isDark={isDark} />
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Desktop Layout with fixed grid structure */
        <div className={`grid gap-2 px-1 sm:px-2 pt-2 ${showRightPanel ? "grid-cols-[1fr_320px]" : "grid-cols-[1fr]"} grid-rows-[600px_560px_auto]`}>
          {/* LEFT PANEL (instruments list) - FIXED SIZE */}
          <div className={`rounded overflow-hidden col-start-1 col-end-2 row-start-1 row-end-2 w-full h-[600px] min-h-[600px] max-h-[600px] ${isDark ? "bg-[#0E1626]" : "bg-white"}`}>
            <MarketOverviewWithTheme
              isDark={isDark}
              selectedSymbol={symbol}
              onSymbolChange={setSymbol}
              onPriceChange={handlePriceChange}
              prices={prices}
              symbols={symbols}
              symbolMetadata={symbolMetadata}
              selectedCategory={selectedCategory}
              onCategoryChange={handleCategoryChange}
              isCategoryLoading={isLoading || isCategoryLoading}
              onBuyClick={() => setShowRightPanel(true)}
              onSellClick={() => setShowRightPanel(true)}
            />
          </div>

          {/* ORDER BOX - FIXED SIZE */}
          {showRightPanel && (
            <div className={`rounded overflow-hidden col-start-2 col-end-3 row-start-1 row-end-3 w-[320px] h-[1160px] ${isDark ? "bg-[#0E1626]" : "bg-white"} relative`}>
              <button
                onClick={() => setShowRightPanel(false)}
                className="absolute top-2 right-2 z-10 w-6 h-6 flex items-center justify-center rounded hover:opacity-70 transition-opacity"
                style={{ backgroundColor: "rgba(255,255,255,0.1)" }}
                title="Close"
              >
                <span className="text-white text-lg">×</span>
              </button>
              <RightPanelWithTheme
                isDark={isDark}
                buyPrice={buyPrice}
                sellPrice={sellPrice}
                selectedSymbol={symbol}
                onPanelOpen={() => setShowRightPanel(true)}
              />
            </div>
          )}

          {/* CHART SECTION - FIXED SIZE */}
          <div className={`rounded overflow-hidden col-start-1 col-end-2 row-start-2 row-end-3 w-full h-[560px] min-h-[560px] max-h-[560px] ${isDark ? "bg-[#0E1626]" : "bg-white"}`}>
            {isChartReady ? (
              <TradingViewWithTheme
                isDark={isDark}
                symbol={symbol}
                interval="1"
                onSymbolChange={setSymbol}
                currentPrice={prices[symbol] || null}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="animate-pulse text-gray-500">
                  <div className="w-32 h-8 bg-gray-700 rounded mb-4"></div>
                  <div className="w-64 h-4 bg-gray-700 rounded"></div>
                </div>
              </div>
            )}
          </div>

          {/* ORDERS TABLE - Fixed at bottom */}
          <div className="mt-2 col-start-1 col-end-3 row-start-3 row-end-4">
            <OrdersTableWithTheme isDark={isDark} />
          </div>
        </div>
      )}
    </div>
  );
};

export default TradePage;
