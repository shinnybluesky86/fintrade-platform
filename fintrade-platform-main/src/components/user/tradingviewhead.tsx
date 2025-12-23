import type React from "react";
import { useEffect, useRef, memo, useState } from "react";
import { priceSocketService } from "../../services/priceSocket";
import { getSymbolPrecision } from "../../config/symbols";

type Props = { 
  isDark?: boolean;
  prices?: Record<string, number>; // Forex prices from parent
};

// Ticker symbols for the header
const TICKER_SYMBOLS = ["EUR/USD", "GBP/USD", "USD/JPY", "XAU/USD", "BTC/USD", "ETH/USD", "I:SPX", "I:NDX"];

const TradingHeaderWidget: React.FC<Props> = ({ isDark, prices: parentPrices }) => {
  // const container = useRef<HTMLDivElement | null>(null);
  // const previousPricesRef = useRef<Record<string, number>>({});
  // const [socketPrices, setSocketPrices] = useState<Record<string, number>>({});

  // // Fallback theme detection if parent does not pass isDark
  // const [observedDark, setObservedDark] = useState<boolean>(() => {
  //   if (typeof document === "undefined") return false;
  //   return document.documentElement.classList.contains("dark");
  // });

  // useEffect(() => {
  //   if (isDark !== undefined) return;
  //   if (typeof document === "undefined") return;

  //   const el = document.documentElement;
  //   const update = () => setObservedDark(el.classList.contains("dark"));
  //   const mo = new MutationObserver(update);
  //   mo.observe(el, { attributes: true, attributeFilter: ["class"] });
  //   return () => mo.disconnect();
  // }, [isDark]);

  // const themeIsDark = isDark ?? observedDark;

  // // Use parent prices if provided, otherwise use socket service
  // useEffect(() => {
  //   // If parent provides prices, use them directly (for ticker symbols)
  //   if (parentPrices && Object.keys(parentPrices).length > 0) {
  //     // Filter parent prices to only include ticker symbols and update socketPrices
  //     setSocketPrices((prev) => {
  //       const updatedPrices = { ...prev };
  //       TICKER_SYMBOLS.forEach((symbol) => {
  //         if (parentPrices[symbol] && parentPrices[symbol] > 0) {
  //           updatedPrices[symbol] = parentPrices[symbol];
  //         }
  //       });
  //       return updatedPrices;
  //     });
  //   }
  // }, [parentPrices]); // Re-run whenever parent prices change

  // // Fallback: Subscribe to socket service if parent doesn't provide prices for all tickers
  // useEffect(() => {
  //   // Only use socket service as fallback if parent prices don't cover all tickers
  //   const hasAllTickers = TICKER_SYMBOLS.every(
  //     (symbol) => parentPrices?.[symbol] && parentPrices[symbol] > 0
  //   );

  //   if (!hasAllTickers) {
  //     // Initialize socket connection for missing tickers
  //     priceSocketService.initialize(TICKER_SYMBOLS);

  //     // Subscribe to price updates
  //     const unsubscribe = priceSocketService.onPriceUpdate((update) => {
  //       // Only update if parent doesn't already have this price
  //       if (!parentPrices?.[update.symbol] || parentPrices[update.symbol] <= 0) {
  //         setSocketPrices((prev) => ({
  //           ...prev,
  //           [update.symbol]: update.price,
  //         }));
  //       }
  //     });

  //     // Cleanup on unmount
  //     return () => {
  //       unsubscribe();
  //     };
  //   }
  // }, [parentPrices]); // Re-run if parent prices change

  // // Convert socket prices to the format expected by the render logic
  // const prices: Record<string, { midPrice: number }> = {};
  // TICKER_SYMBOLS.forEach((symbol) => {
  //   const price = socketPrices[symbol];
  //   if (price && price > 0) {
  //     prices[symbol] = { midPrice: price };
  //   }
  // });

  // // Custom ticker tape with LIVE prices
  // useEffect(() => {
  //   const host = container.current;
  //   if (!host) return;

  //   host.innerHTML = "";

  //   // Create custom ticker tape
  //   const tickerContainer = document.createElement("div");
  //   tickerContainer.className = "flex items-center space-x-6 overflow-hidden";
  //   tickerContainer.style.cssText = `
  //     height: 40px;
  //     background: ${themeIsDark ? '#1a1a1a' : '#f8f9fa'};
  //     border-bottom: 1px solid ${themeIsDark ? '#333' : '#e5e7eb'};
  //     padding: 0 16px;
  //   `;

  //   TICKER_SYMBOLS.forEach((symbol) => {
  //     const price = prices[symbol]?.midPrice;
  //     const prevPrice = previousPricesRef.current[symbol] || price || 0;
      
  //     // Update previous price
  //     if (price && price > 0) {
  //       previousPricesRef.current[symbol] = price;
  //     }

  //     // Calculate change
  //     const change = price && prevPrice ? price - prevPrice : 0;
  //     const changeStr = price && prevPrice 
  //       ? `${change >= 0 ? '+' : ''}${change.toFixed(getSymbolPrecision(symbol))}`
  //       : "—";

  //     // Format price
  //     const precision = getSymbolPrecision(symbol);
  //     const priceStr = price && price > 0 
  //       ? price.toFixed(precision)
  //       : "—";

  //     // Display name mapping
  //     const displayNames: Record<string, string> = {
  //       "I:SPX": "S&P 500",
  //       "I:NDX": "NASDAQ",
  //     };
  //     const displayName = displayNames[symbol] || symbol;

  //     const symbolDiv = document.createElement("div");
  //     symbolDiv.className = "flex items-center space-x-2 whitespace-nowrap";
      
  //     const symbolName = document.createElement("span");
  //     symbolName.textContent = displayName;
  //     symbolName.style.cssText = `
  //       font-weight: 600;
  //       color: ${themeIsDark ? '#e5e7eb' : '#374151'};
  //       font-size: 12px;
  //     `;

  //     const priceEl = document.createElement("span");
  //     priceEl.textContent = priceStr;
  //     priceEl.style.cssText = `
  //       font-weight: 500;
  //       color: ${themeIsDark ? '#f3f4f6' : '#111827'};
  //       font-size: 12px;
  //     `;

  //     const changeEl = document.createElement("span");
  //     changeEl.textContent = changeStr;
  //     const isPositive = change >= 0;
  //     changeEl.style.cssText = `
  //       font-weight: 500;
  //       color: ${isPositive ? '#10b981' : '#ef4444'};
  //       font-size: 12px;
  //     `;

  //     symbolDiv.appendChild(symbolName);
  //     symbolDiv.appendChild(priceEl);
  //     symbolDiv.appendChild(changeEl);
  //     tickerContainer.appendChild(symbolDiv);
  //   });

  //   // host.appendChild(tickerContainer);
  // }, [themeIsDark, socketPrices]);

  // return <div className="tradingview-widget-container" ref={container} />;
  return <div></div>;
};

export default memo(TradingHeaderWidget);
