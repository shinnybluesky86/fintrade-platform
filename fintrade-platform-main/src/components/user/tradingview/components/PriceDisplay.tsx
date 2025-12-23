/**
 * Price Display Component
 * Shows current price, change, and change percentage
 */

import type React from "react";
import { getSymbolPrecision } from "../../../../config/symbols";

interface PriceDisplayProps {
  symbol: string;
  currentPrice: number | null;
  priceChange: number;
  priceChangePercent: number;
  isMobile: boolean;
}

export const PriceDisplay: React.FC<PriceDisplayProps> = ({
  symbol,
  currentPrice,
  priceChange,
  priceChangePercent,
  isMobile,
}) => {
  if (currentPrice === null) return null;

  return (
    <div
      className={`absolute ${isMobile ? "top-2 left-2" : "top-3 left-3"} z-[200] dark:bg-black/80 bg-white/90 ${isMobile ? "p-1.5 px-2" : "p-2 px-3"} rounded-md border dark:border-white/10 border-black/10 flex flex-col gap-0.5 ${isMobile ? "min-w-[100px] max-w-[45%]" : "min-w-[120px]"}`}
    >
      <div className={`${isMobile ? "text-[9px]" : "text-[11px]"} dark:text-[#E5E7EB] text-[#111827] opacity-70`}>
        {symbol}
      </div>
      <div className={`${isMobile ? "text-sm" : "text-lg"} font-semibold dark:text-[#E5E7EB] text-[#111827] font-mono`}>
        {currentPrice.toFixed(getSymbolPrecision(symbol))}
      </div>
      <div className={`${isMobile ? "text-[10px]" : "text-xs"} ${priceChange >= 0 ? "text-[#10b981]" : "text-[#ef4444]"} font-medium`}>
        {priceChange >= 0 ? "+" : ""}
        {priceChange.toFixed(getSymbolPrecision(symbol))}
        ({priceChangePercent >= 0 ? "+" : ""}
        {priceChangePercent.toFixed(2)}%)
      </div>
    </div>
  );
};

