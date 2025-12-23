/**
 * Hook for fetching and managing chart data
 */

import { useQuery } from "@tanstack/react-query";
import { fetchMarketData, type IntervalKey } from "../../../../services/api";
import { getTimeframeConfig, filterToMax5Years, sampleCandles, convertCandlesToChartData } from "../utils";
import type { Timeframe, ChartType } from "../types";

export function useChartData(
  symbol: string,
  timeframe: Timeframe,
  interval: IntervalKey,
  chartType: ChartType,
  enabled = true
) {
  const timeframeConfig = getTimeframeConfig(timeframe, interval);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["chartData", symbol, timeframe, interval],
    queryFn: async () => {

      const data = await fetchMarketData(symbol, [], timeframeConfig.interval);

      if (!data.candles || data.candles.length === 0) {
        return { candles: [], chartData: [] };
      }

      // Filter to max 5 years
      let processedCandles = filterToMax5Years(data.candles);

      // Sample if needed
      processedCandles = sampleCandles(processedCandles, 2000);

      // Convert to chart format
      const chartData = convertCandlesToChartData(processedCandles, chartType);

      return {
        candles: processedCandles,
        chartData,
      };
    },
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Refetch every minute
    enabled: enabled && !!symbol,
    retry: 2,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  return {
    candles: data?.candles || [],
    chartData: data?.chartData || [],
    isLoading,
    error,
    refetch,
  };
}

