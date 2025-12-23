/**
 * Lazy Chart Loader Component
 * Defers chart rendering until after symbols are loaded
 * Improves perceived performance by showing symbols list first
 */

import React, { Suspense, lazy, type ReactNode } from 'react';

// Lazy load the chart component
const TradingViewWidget = lazy(() =>
  import('./user/tradingviewwidget').then(mod => ({
    default: mod.default
  }))
);

// Skeleton loader for chart
export function ChartSkeleton() {
  return (
    <div className="w-full h-screen bg-gray-900 animate-pulse flex items-center justify-center">
      <div className="text-center">
        <div className="w-32 h-8 bg-gray-700 rounded mx-auto mb-4"></div>
        <div className="w-64 h-4 bg-gray-700 rounded"></div>
      </div>
    </div>
  );
}

interface LazyChartLoaderProps {
  shouldLoad: boolean;
  fallback?: ReactNode;
  [key: string]: any;
}

/**
 * Lazy Chart Loader
 * Only renders chart when shouldLoad is true (after symbols are loaded)
 */
export function LazyChartLoader({ shouldLoad, fallback, ...props }: LazyChartLoaderProps) {
  if (!shouldLoad) {
    return fallback || <ChartSkeleton />;
  }

  return (
    <Suspense fallback={fallback || <ChartSkeleton />}>
      <TradingViewWidget {...props} />
    </Suspense>
  );
}

export default LazyChartLoader;
