/**
 * Hook for managing real-time price updates
 */

import { useEffect, useRef } from "react";
import { marketConnector } from "../../../../services/marketConnector";
import type { ISeriesApi, UTCTimestamp } from "lightweight-charts";
import type { ChartType } from "../types";
import { createUpdateData } from "../utils";

interface UseRealtimeUpdatesProps {
  symbol: string;
  chartReady: boolean;
  series: React.RefObject<ISeriesApi<"Candlestick"> | ISeriesApi<"Line"> | ISeriesApi<"Area"> | null>;
  chartType: ChartType;
  onPriceUpdate?: (price: number) => void;
}

export function useRealtimeUpdates({
  symbol,
  chartReady,
  series,
  chartType,
  onPriceUpdate,
}: UseRealtimeUpdatesProps) {
  const lastPriceRef = useRef<number | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!chartReady || !series.current || !symbol) return;

    // Subscribe to price updates
    const unsubscribe = marketConnector.subscribeToTicks(symbol, (priceData) => {

      try {
        const currentSeries = series.current;
        if (!currentSeries) return;

        const currentPrice = priceData.price;
        if (currentPrice <= 0) return;

        // Get last point to update candle
        const seriesData = currentSeries.data();
        const lastPoint = seriesData && seriesData.length > 0 ? seriesData[seriesData.length - 1] : null;

        // ✅ FIX: Use the timestamp from price data if available, otherwise use current time
        // This ensures chart timestamps match the exact time the price was received
        const now = (priceData.timestamp && priceData.timestamp > 0)
          ? Math.floor(priceData.timestamp / 1000) as UTCTimestamp
          : Math.floor(Date.now() / 1000) as UTCTimestamp;

        // Create update data
        const updateData = createUpdateData(now, currentPrice, chartType, lastPoint);

        // Update the last candle or add new one
        if (lastPoint && typeof lastPoint.time === "number") {
          const lastTime = lastPoint.time;
          const timeDiff = now - lastTime;

          // If within the same interval, update the last candle
          // Otherwise, add a new candle
          if (timeDiff < 60) {
            // Same minute - update last candle
            try {
              currentSeries.update(updateData);
            } catch (e) {
              // If update fails, add new candle
              currentSeries.update(updateData);
            }
          } else {
            // New interval - add new candle
            currentSeries.update(updateData);
          }
        } else {
          // No data yet, add first point
          currentSeries.update(updateData);
        }

        lastPriceRef.current = currentPrice;
        onPriceUpdate?.(currentPrice);
      } catch (error) {
        if (import.meta.env.DEV) {
          console.error("Error updating chart with real-time price:", error);
        }
      }
    });

    unsubscribeRef.current = unsubscribe;

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [symbol, chartReady, chartType, onPriceUpdate]);

  return {
    lastPrice: lastPriceRef.current,
  };
}

