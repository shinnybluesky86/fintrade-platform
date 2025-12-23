/**
 * TradingView Chart Configuration
 * Chart initialization and styling configuration
 */

import type { IChartApi } from "lightweight-charts";
import { ColorType, CrosshairMode } from "lightweight-charts";
import type { ChartConfig, Timeframe, IntervalKey } from "./types";
import { formatTimeLabel } from "./utils";

/**
 * Create chart configuration options
 */
export function createChartConfig(
  container: HTMLDivElement,
  theme: ChartConfig,
  selectedInterval: IntervalKey,
  selectedTimeframe: Timeframe
) {
  const rect = container.getBoundingClientRect();
  const computedStyle = window.getComputedStyle(container);
  const parent = container.parentElement;
  const parentRect = parent ? parent.getBoundingClientRect() : null;

  const width =
    rect.width ||
    container.clientWidth ||
    (parentRect ? parentRect.width : 0) ||
    Number.parseInt(computedStyle.width) ||
    800;
  const height =
    rect.height ||
    container.clientHeight ||
    (parentRect ? parentRect.height : 0) ||
    Number.parseInt(computedStyle.height) ||
    480;

  return {
    layout: {
      background: {
        type: ColorType.Solid,
        color: theme.backgroundColor,
      },
      textColor: theme.textColor,
    },
    grid: {
      vertLines: {
        visible: true,
        color: theme.gridColor,
        style: 2, // Dotted
      },
      horzLines: {
        visible: true,
        color: theme.gridColor,
        style: 2, // Dotted
      },
    },
    rightPriceScale: {
      borderVisible: false,
      scaleMargins: { top: 0.1, bottom: 0.1 },
      autoScale: true,
    },
    leftPriceScale: { visible: false },
    timeScale: {
      borderVisible: false,
      secondsVisible: false,
      rightOffset: 0,
      rightBarStaysOnScroll: true,
      barSpacing: 3,
      minBarSpacing: 2,
      fixLeftEdge: false,
      fixRightEdge: false,
      lockVisibleTimeRangeOnResize: true,
      timeVisible: true,
      tickMarkFormatter: (time: any, tickMarkType: any, locale: string) => {
        try {
          let timestamp: number;

          if (typeof time === "number") {
            timestamp = time;
          } else if (time && typeof time === "object" && "year" in time) {
            const bd = time as any;
            timestamp = Math.floor(
              Date.UTC(bd.year, bd.month - 1, bd.day, 0, 0, 0) / 1000
            );
          } else {
            return "";
          }

          return formatTimeLabel(timestamp, selectedInterval, selectedTimeframe);
        } catch (e) {
          return "";
        }
      },
    },
    crosshair: {
      mode: CrosshairMode.Normal,
      vertLine: {
        color: theme.crosshairColor,
        style: 2, // Dashed
        width: 1,
      },
      horzLine: {
        color: theme.crosshairColor,
        style: 2, // Dashed
        width: 1,
      },
    },
    handleScroll: {
      mouseWheel: false,
      pressedMouseMove: true,
    },
    handleScale: {
      axisPressedMouseMove: true,
      mouseWheel: false,
      pinch: true,
    },
    width: Math.max(320, Math.floor(width)),
    height: Math.max(240, Math.floor(height)),
  };
}

/**
 * Create series configuration based on chart type
 */
export function createSeriesConfig(chartType: "Candlestick" | "Line" | "Area", theme: ChartConfig) {
  const baseConfig = {
    priceFormat: {
      type: "price" as const,
      precision: 6,
      minMove: 0.000001,
    },
  };

  if (chartType === "Candlestick") {
    return {
      ...baseConfig,
      upColor: theme.upColor,
      downColor: theme.downColor,
      borderVisible: false,
      wickUpColor: theme.upColor,
      wickDownColor: theme.downColor,
    };
  } else if (chartType === "Line") {
    return {
      ...baseConfig,
      color: theme.lineColor,
      lineWidth: 2,
    };
  } else {
    return {
      ...baseConfig,
      lineColor: theme.lineColor,
      topColor: theme.areaTopColor,
      bottomColor: theme.areaBottomColor,
      lineWidth: 2,
    };
  }
}

