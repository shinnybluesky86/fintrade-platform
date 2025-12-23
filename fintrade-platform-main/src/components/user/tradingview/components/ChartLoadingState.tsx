/**
 * Chart Loading State Component
 */

import type React from "react";

interface ChartLoadingStateProps {
  chartReady: boolean;
  loadingMore: boolean;
  isMarketDataLoading: boolean;
  hasExistingData: boolean;
  symbol: string;
}

export const ChartLoadingState: React.FC<ChartLoadingStateProps> = ({
  chartReady,
  loadingMore,
  isMarketDataLoading,
  hasExistingData,
  symbol,
}) => {
  // Show loading if:
  // 1. Chart is not ready, OR
  // 2. Loading more data (pagination), OR
  // 3. Loading market data AND we don't have existing data (initial load only, not background refresh)
  const shouldShowLoading = !chartReady || loadingMore || (isMarketDataLoading && !hasExistingData);
  
  if (!shouldShowLoading) return null;

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center z-[100] dark:bg-[#0B1220]/90 bg-white/90 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-[3px] dark:border-white/10 border-black/10 dark:border-t-[#3b82f6] border-t-[#2563eb] rounded-full animate-spin" />
        <div className="text-sm dark:text-[#E5E7EB] text-[#111827] font-medium">
          {!chartReady
            ? "Initializing chart..."
            : loadingMore
            ? "Loading more data..."
            : isMarketDataLoading
            ? "Loading chart data..."
            : "Loading..."}
        </div>
        <div className="text-xs dark:text-white/60 text-black/60">{symbol}</div>
      </div>
    </div>
  );
};

