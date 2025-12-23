import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, isCanceledError } from "../../services/api";
import { enrichedSymbolsGroups, type SymbolItem, getSymbolPrecision } from "../../config/symbols";
import { marketConnector } from "../../services/marketConnector";
import CategoryFilterButtons from "./CategoryFilterButtons";
import TradingInstrumentsStrip from "./TradingInstrumentsStrip";

type Props = {
  selectedSymbol: string;
  onSymbolChange: (symbol: string) => void;
  onPriceChange: (buy: string | null, sell: string | null) => void;
  isDark?: boolean;
  prices?: Record<string, number>; // Prices from parent
  symbols?: string[]; // Symbols list from parent (to avoid duplicate API call)
  symbolMetadata?: Record<string, { name: string; category: string; spread: number }>; // Symbol metadata from parent
  selectedCategory?: string;
  onCategoryChange?: (category: string) => void;
  isCategoryLoading?: boolean;
  onBuyClick?: () => void;
  onSellClick?: () => void;
};

// Constants
const SEARCH_DEBOUNCE_MS = 300;
const PRICE_LOADING_DELAY_MS = 100;

// Helper: Calculate spread based on precision
const getSpread = (precision: number): number => {
  if (precision >= 5) return 0.003;
  if (precision === 3) return 0.01;
  return 3;
};

// Helper: Check if enough prices are loaded
const hasEnoughPrices = (symbols: SymbolItem[], prices: Record<string, number>): boolean => {
  if (symbols.length === 0) return false;

  const symbolsWithPrices = symbols.filter(s => {
    const price = prices[s.name];
    return price != null && price > 0;
  }).length;

  const minRequired = Math.min(
    Math.max(3, Math.floor(symbols.length * 0.5)),
    symbols.length
  );

  return symbolsWithPrices >= minRequired;
};

// Helper: Create SymbolItem from symbol name, using database metadata when available
const createSymbolItem = (
  symbol: string,
  enrichedSymbols: typeof enrichedSymbolsGroups,
  dbMetadata?: Record<string, { name: string; category: string }>
): SymbolItem => {
  // First, try to use database metadata (real data from DB)
  if (dbMetadata && dbMetadata[symbol]) {
    const metadata = dbMetadata[symbol];
    // Use database name directly as displayName (it's already formatted correctly)
    const displayName = metadata.name || symbol;

    // Try to find logo/metadata from static config as fallback
    let logo: string | undefined = undefined;
    let tradingViewSymbol: string | undefined = undefined;
    let exchange: string | undefined = undefined;

    for (const group of enrichedSymbols) {
      const found = group.symbols.find(s => s.name === symbol);
      if (found) {
        logo = found.logo;
        tradingViewSymbol = found.tradingViewSymbol;
        exchange = found.exchange;
        break;
      }
    }

    return {
      name: symbol,
      displayName: displayName || symbol,
      logo,
      tradingViewSymbol,
      exchange
    };
  }

  // Fallback: Search through static enrichedSymbols groups
  for (const group of enrichedSymbols) {
    const found = group.symbols.find(s => s.name === symbol);
    if (found) return found;
  }

  // If not found anywhere, create a basic SymbolItem
  let displayName = symbol;
  if (symbol.includes("/")) {
    displayName = symbol.replace(/\//g, "");
  } else if (symbol.startsWith("I:")) {
    displayName = symbol.replace("I:", "");
  }

  return { name: symbol, displayName };
};

function MarketViewWidget({
  selectedSymbol,
  onSymbolChange,
  onPriceChange,
  isDark = true,
  prices: parentPrices,
  symbols: parentSymbols,
  symbolMetadata: parentSymbolMetadata,
  selectedCategory: parentSelectedCategory,
  onCategoryChange: parentOnCategoryChange,
  isCategoryLoading: parentIsCategoryLoading,
  onBuyClick,
  onSellClick,
}: Props) {
  // Use local state only for standalone mode
  const [localPrices, setLocalPrices] = useState<Record<string, number>>({});

  // Derived state: Use parent prices if available, otherwise local
  const prices = parentPrices ?? localPrices;

  const [activeGroup, setActiveGroup] = useState<string>(parentSelectedCategory || "Forex");
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isCategoryLoading, setIsCategoryLoading] = useState(false);
  const [dbSymbols, setDbSymbols] = useState<string[]>([]);
  const [dbSymbolMetadata, setDbSymbolMetadata] = useState<Record<string, { name: string; category: string; spread: number }>>({});
  const [isMobile, setIsMobile] = useState(false);

  const prevCategoryRef = useRef<string | null>(null);
  const lastAutoSelectedCategoryRef = useRef<string | null>(null);

  // Memoized constants
  const enrichedSymbols = useMemo(() => enrichedSymbolsGroups, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchDebounced(search);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [search]);

  // Mobile detection
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Sync activeGroup with parent selectedCategory
  useEffect(() => {
    if (parentSelectedCategory && parentSelectedCategory !== activeGroup) {
      setActiveGroup(parentSelectedCategory);
    }
  }, [parentSelectedCategory, activeGroup]);

  // Sync category loading state from parent
  useEffect(() => {
    if (parentIsCategoryLoading !== undefined) {
      setIsCategoryLoading(parentIsCategoryLoading);
    }
  }, [parentIsCategoryLoading]);

  // Use parent-provided symbols and metadata to avoid duplicate API calls
  // Only fetch independently if parent doesn't provide data
  useEffect(() => {
    // If parent provides symbols and metadata, use them directly (no API call needed)
    // But only clear loading if parent is not in loading state
    if (parentSymbols && parentSymbols.length > 0 && parentSymbolMetadata) {
      setDbSymbols(parentSymbols);
      setDbSymbolMetadata(parentSymbolMetadata);
      // Only clear loading if parent is not loading (parent manages loading state)
      if (!parentIsCategoryLoading) {
        setIsCategoryLoading(false);
        setIsInitialLoad(false);
      }
      return;
    }

    // Only fetch if parent doesn't provide data (fallback for standalone usage)
    const isFirstFetch = prevCategoryRef.current === null;
    const hasCategoryChanged = prevCategoryRef.current !== activeGroup;

    // Run on first mount (page refresh/reload) or when category changes
    if (!isFirstFetch && !hasCategoryChanged) {
      return;
    }

    prevCategoryRef.current = activeGroup;

    // Don't clear existing data immediately - keep showing previous category while loading
    // Only set loading state, don't reset symbols to avoid flickering
    if (parentIsCategoryLoading === undefined) {
      setIsCategoryLoading(true);
    }
    // Reset auto-selection tracking when category changes
    lastAutoSelectedCategoryRef.current = null;

    const fetchDbSymbols = async () => {
      try {
        const response = await api.get("/market/prices", {
          params: { category: activeGroup }
        });
        const pricesData = response.data.prices || {};
        const symbolsMetadata = response.data.symbols || {}; // Get symbol metadata from database
        let symbols = Object.keys(pricesData).filter(symbol => symbol && symbol.length > 0);
        // Fallback: if no price entries, use metadata keys to populate symbols
        if (symbols.length === 0 && symbolsMetadata && typeof symbolsMetadata === 'object') {
          symbols = Object.keys(symbolsMetadata).filter(symbol => symbol && symbol.length > 0);
        }

        // Update symbols and metadata immediately
        setDbSymbols(symbols);
        setDbSymbolMetadata(symbolsMetadata); // Store symbol metadata from database

        // Clear loading as soon as we have data
        setIsCategoryLoading(false);
        setIsInitialLoad(false);

        if (symbols.length > 0) {
          onSymbolChange(symbols[0]);
        } else {
          onSymbolChange("");
        }
      } catch (error: any) {
        if (isCanceledError(error)) {
          return;
        }
        console.error("Failed to fetch symbols from /prices:", error);
        setDbSymbols([]);
        setDbSymbolMetadata({});
        // Clear loading even on error
        setIsCategoryLoading(false);
        setIsInitialLoad(false);
      }
    };

    fetchDbSymbols();
  }, [activeGroup, parentSymbols, parentSymbolMetadata, parentIsCategoryLoading, onSymbolChange]);

  // Subscribe to price updates via WebSocket with category name
  useEffect(() => {
    // If parent provides prices, use them and manage loading state
    if (parentPrices !== undefined) {
      if (Object.keys(parentPrices).length > 0) {
        setIsInitialLoad(false);
        setIsCategoryLoading(false);
      }
      return;
    }

    // Only subscribe independently if parent doesn't provide prices
    // Use activeGroup (category name) for WebSocket subscription
    console.log('Subscribing to category via WebSocket:', activeGroup);
    marketConnector.setActiveSymbol(selectedSymbol, activeGroup);

    const unsubscribe = marketConnector.subscribeToPrices((priceMap) => {
      // Force new object reference for local state update
      setLocalPrices((prevPrices) => ({ ...prevPrices, ...priceMap }));
    });

    return unsubscribe;
  }, [activeGroup, parentPrices !== undefined, selectedSymbol]);

  // Update buy/sell prices when selected symbol or prices change
  useEffect(() => {
    // If symbol is empty, clear prices
    if (!selectedSymbol || selectedSymbol.trim() === "") {
      onPriceChange(null, null);
      return;
    }

    const price = prices[selectedSymbol];
    if (price !== undefined) {
      const precision = getSymbolPrecision(selectedSymbol);
      // Use spread from database metadata, fallback to hardcoded getSpread if not available
      const symbolMetadata = dbSymbolMetadata[selectedSymbol];
      const spread = symbolMetadata?.spread !== undefined ? symbolMetadata.spread : getSpread(precision);
      onPriceChange(
        (price + spread).toFixed(precision),
        (price - spread).toFixed(precision)
      );
    }
  }, [selectedSymbol, prices, dbSymbolMetadata, onPriceChange]);

  // Convert database symbols to SymbolItem[] format, using real database metadata
  const dbSymbolItems: SymbolItem[] = useMemo(() => {
    if (dbSymbols.length === 0) {
      return [];
    }
    return dbSymbols.map(symbol => createSymbolItem(symbol, enrichedSymbols, dbSymbolMetadata));
  }, [dbSymbols, enrichedSymbols, dbSymbolMetadata]);

  // Filter active symbols based on search and category
  const activeSymbols: SymbolItem[] = useMemo(() => {
    const symbolsToUse = dbSymbolItems.length > 0
      ? dbSymbolItems
      : [];

    if (searchDebounced.trim()) {
      const searchLower = searchDebounced.toLowerCase();
      return symbolsToUse.filter((s) =>
        s.displayName.toLowerCase().includes(searchLower) ||
        s.name.toLowerCase().includes(searchLower)
      );
    }

    if (dbSymbolItems.length > 0) {
      return symbolsToUse;
    }

    return [];
  }, [activeGroup, searchDebounced, dbSymbolItems, enrichedSymbols]);

  // Check if enough prices are loaded and clear loading state
  // Optimized: Clear loading faster when parent provides data
  useEffect(() => {
    // If parent provides prices and symbols, respect parent's loading state
    if (parentPrices && parentSymbols && parentSymbols.length > 0) {
      setIsInitialLoad(false);
      // Only clear category loading if parent is not loading
      // This ensures spinner shows while parent is fetching
      if (parentIsCategoryLoading === false || parentIsCategoryLoading === undefined) {
        setIsCategoryLoading(false);
      }
      return;
    }

    // Don't clear loading if we're still loading category data
    if (isCategoryLoading && activeSymbols.length === 0) {
      return;
    }

    // If we have symbols, clear initial load but keep category loading if parent is loading
    if (activeSymbols.length > 0) {
      setIsInitialLoad(false);
      // Only clear category loading if parent is not loading
      if (parentIsCategoryLoading === false || parentIsCategoryLoading === undefined) {
        setIsCategoryLoading(false);
      }
      return;
    }

    // Only if no symbols at all, wait a bit to confirm
    if (activeSymbols.length === 0) {
      setIsInitialLoad(false);
      // Only clear category loading if we've confirmed there are no symbols and parent is not loading
      if (dbSymbols.length === 0) {
        if (parentIsCategoryLoading === false || parentIsCategoryLoading === undefined) {
          setIsCategoryLoading(false);
        }
      }
      return;
    }
  }, [activeSymbols, dbSymbols.length, parentPrices, parentSymbols, isCategoryLoading, parentIsCategoryLoading]);

  // Auto-select first symbol when category changes or page loads
  // This waits for category data to be fully loaded before selecting
  useEffect(() => {
    // Skip if we're still loading category data - wait until it's loaded
    if (isCategoryLoading) {
      return;
    }

    // Skip if search is active (user is searching, don't auto-select)
    if (searchDebounced.trim()) {
      return;
    }

    // Check if this is initial load or category changed
    const isInitialLoad = lastAutoSelectedCategoryRef.current === null;
    const categoryChanged = lastAutoSelectedCategoryRef.current !== activeGroup;

    // Only proceed if it's initial load or category changed
    if (!isInitialLoad && !categoryChanged) {
      return;
    }

    // Wait for category data to be loaded
    // Ensure we've fetched data for the current category
    // prevCategoryRef is set to activeGroup when fetch starts
    if (prevCategoryRef.current !== activeGroup) {
      // Haven't fetched for this category yet, wait
      return;
    }

    // At this point, category loading is complete (isCategoryLoading is false)
    // If category is empty (no symbols), set symbol to empty string
    if (dbSymbols.length === 0) {
      if (selectedSymbol) {
        onSymbolChange("");
        onPriceChange(null, null);
      }
      lastAutoSelectedCategoryRef.current = activeGroup;
      return;
    }

    // Auto-select first symbol in category
    // Wait for activeSymbols to be populated (should have symbols since dbSymbols has data)
    if (activeSymbols.length > 0) {
      const firstSymbol = activeSymbols[0].name;
      if (firstSymbol) {
        // On initial load or category change, always select first symbol
        // This ensures page reload/refresh always selects first symbol of category
        onSymbolChange(firstSymbol);
        lastAutoSelectedCategoryRef.current = activeGroup;
      }
    }
  }, [activeSymbols, activeGroup, isCategoryLoading, searchDebounced, selectedSymbol, onSymbolChange, onPriceChange, dbSymbols.length]);

  // Handlers - Optimized for instant UI feedback
  const handleTabChange = useCallback((tabName: string) => {
    // Optimistic update: change category immediately for instant visual feedback
    setActiveGroup(tabName);
    setSearch("");
    // Only set loading if parent doesn't manage it
    if (parentIsCategoryLoading === undefined) {
      setIsCategoryLoading(true);
    }
    // Notify parent immediately
    parentOnCategoryChange?.(tabName);
    // Reset auto-selection tracking when category changes
    lastAutoSelectedCategoryRef.current = null;
  }, [parentOnCategoryChange, parentIsCategoryLoading]);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
  }, []);

  // Compute loading state - show spinner when category is loading
  const isLoading = isCategoryLoading || (parentIsCategoryLoading === true);

  const loadingMessage = isInitialLoad
    ? "Loading prices..."
    : `Loading ${activeGroup}...`;

  return (
    <div
      className={`flex flex-col overflow-hidden ${isDark ? "text-white" : "text-gray-900"} ${isMobile ? "h-[280px] min-h-[280px] max-h-[280px]" : "h-[600px] min-h-[600px] max-h-[600px]"}`}
    >
      {/* Search Input */}
      <div className={`shrink-0 ${isMobile ? "p-1.5" : "p-2"}`}>
        <input
          type="text"
          name="search"
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search any symbol from all categories..."
          className={`w-full rounded-md outline-none border ${isMobile ? "h-7 px-2 text-xs" : "h-8 px-3 text-sm"} ${isDark ? "bg-[#0B1220] border-white/10 text-white" : "bg-[#F8FAFC] border-black/10 text-slate-900"}`}
        />
        {searchDebounced.trim() && (
          <div className={`text-xs mt-1 px-1 ${isDark ? "text-white/60" : "text-black/60"}`}>
            🔍 Searching across all categories ({activeSymbols.length} results)
          </div>
        )}
      </div>

      {/* Trading Instruments Strip */}
      <div className={`min-h-0 overflow-hidden relative ${isMobile ? "flex-[0_1_auto] max-h-[180px]" : "flex-1"}`}>
        {process.env.NODE_ENV === 'development' && (
          <div className="text-[10px] py-0.5 px-2 text-gray-500">
            Prices: {Object.keys(prices).length} | Symbols: {activeSymbols.length}
          </div>
        )}

        {/* Loading overlay */}
        {isLoading && (
          <div
            className={`absolute inset-0 flex flex-col items-center justify-center z-20 backdrop-blur-sm ${isDark ? "bg-[rgba(11,18,32,0.95)]" : "bg-[rgba(255,255,255,0.95)]"}`}
          >
            <div className="flex flex-col items-center gap-3">
              <div
                className={`w-10 h-10 rounded-full animate-spin border-[3px] border-t-[#1CD4F2] ${isDark ? "border-white/10" : "border-black/10"}`}
              />
              <div className={`text-sm font-medium ${isDark ? "text-gray-200" : "text-gray-900"}`}>
                {loadingMessage}
              </div>
              {process.env.NODE_ENV === 'development' && !parentIsCategoryLoading && (
                <div className={`text-xs ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                  {activeSymbols.filter(s => prices[s.name] != null && prices[s.name] > 0).length} / {activeSymbols.length} prices loaded
                </div>
              )}
            </div>
          </div>
        )}

        <TradingInstrumentsStrip
          instruments={activeSymbols}
          prices={prices}
          selectedSymbol={selectedSymbol}
          onSymbolChange={onSymbolChange}
          isDark={isDark}
          symbolMetadata={dbSymbolMetadata}
          onBuyClick={onBuyClick}
          onSellClick={onSellClick}
        />
      </div>

      {/* Visual Separator */}
      {!isMobile && (
        <div className="shrink-0 px-2 pt-2 pb-1">
          <div
            className={`h-px w-full opacity-20 ${isDark ? "bg-white/20" : "bg-black/20"}`}
          />
        </div>
      )}

      {/* Category Filter Buttons */}
      <div className={`shrink-0 ${isMobile ? "px-1 py-0.5" : "p-2"}`}>
        <CategoryFilterButtons
          activeGroup={activeGroup}
          onGroupChange={handleTabChange}
          isDark={isDark}
        />
      </div>
    </div>
  );
}

export default MarketViewWidget;
