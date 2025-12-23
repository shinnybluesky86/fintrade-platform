/**
 * TradingView Chart Types and Interfaces
 * Centralized type definitions for the chart component
 */

import type { IChartApi, ISeriesApi, UTCTimestamp, BusinessDay } from "lightweight-charts";
import type { IntervalKey } from "@/services/api";

// Re-export types for convenience
export type { IntervalKey } from "@/services/api";
export type { UTCTimestamp } from "lightweight-charts";

export enum ChartType {
  Candlestick = "Candlestick",
  Line = "Line",
  Area = "Area",
}

export enum Tool {
  None = "None",
  Crosshair = "Crosshair",
  Trendline = "Trendline",
  Horizontal = "Horizontal",
}

export type Timeframe = "5Y" | "1Y" | "6M" | "3M" | "1M" | "5D" | "1D";

export interface TimeframeConfig {
  interval: IntervalKey;
  label: string;
}

export interface Drawing {
  type: "trendline" | "horizontal";
  points: Array<{ time: number; price: number }>;
  color?: string;
  currentX?: number;
  currentY?: number;
}

export interface ChartProps {
  symbol?: string;
  interval?: IntervalKey;
  autosize?: boolean;
  isDark?: boolean;
  onSymbolChange?: (symbol: string) => void;
  currentPrice?: number | null;
}

export interface ChartState {
  tool: Tool;
  chartType: ChartType;
  emaOn: boolean;
  chartReady: boolean;
  selectedTimeframe: Timeframe;
  selectedInterval: IntervalKey;
  isPercentageView: boolean;
  isLogScale: boolean;
  isAutoScale: boolean;
  showZoomHint: boolean;
  currentPrice: number | null;
  priceChange: number;
  priceChangePercent: number;
  isMobile: boolean;
}

export interface CrosshairData {
  price: number | null;
  time: string | null;
  x: number | null;
  y: number | null;
}

export interface ChartRefs {
  wrap: React.RefObject<HTMLDivElement>;
  canvas: React.RefObject<HTMLCanvasElement>;
  chart: React.RefObject<IChartApi | null>;
  series: React.RefObject<ISeriesApi<"Candlestick"> | ISeriesApi<"Line"> | ISeriesApi<"Area"> | null>;
  ema: React.RefObject<ISeriesApi<"Line"> | null>;
  resizeObserver: React.RefObject<ResizeObserver | null>;
  crosshairUnsubscribe: React.RefObject<(() => void) | null>;
  timeRangeUnsubscribe: React.RefObject<(() => void) | null>;
}

export interface ChartConfig {
  theme: "dark" | "light";
  backgroundColor: string;
  textColor: string;
  gridColor: string;
  upColor: string;
  downColor: string;
  lineColor: string;
  areaTopColor: string;
  areaBottomColor: string;
  crosshairColor: string;
}

export type CandleTime = UTCTimestamp | BusinessDay;

