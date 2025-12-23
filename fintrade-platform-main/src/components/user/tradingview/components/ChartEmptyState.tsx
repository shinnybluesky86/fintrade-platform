/**
 * Chart Empty State Component
 */

import type React from "react";
import { getSymbolPrecision } from "../../../../config/symbols";

interface ChartEmptyStateProps {
  symbol: string;
  currentPrice?: number;
}

export const ChartEmptyState: React.FC<ChartEmptyStateProps> = ({
  symbol,
  currentPrice,
}) => {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center z-[100] dark:bg-[#0B1220]/80 bg-white/80 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3 text-center px-4">
        <div className="text-4xl">📊</div>
        <div className="text-sm dark:text-[#E5E7EB] text-[#111827] font-medium">
          No historical data available
        </div>
        <div className="text-xs dark:text-white/60 text-black/60">{symbol}</div>
        {currentPrice && currentPrice > 0 && (
          <div className="text-xs dark:text-white/80 text-black/80 mt-2">
            Current Price: {currentPrice.toFixed(getSymbolPrecision(symbol))}
          </div>
        )}
        <div className="text-[10px] dark:text-white/50 text-black/50 mt-2 max-w-md">
          The API returned no candle data. This may be due to:
          <br />• Market is closed
          <br />• Data source unavailable
          <br />• Symbol not supported
        </div>
      </div>
    </div>
  );
};

