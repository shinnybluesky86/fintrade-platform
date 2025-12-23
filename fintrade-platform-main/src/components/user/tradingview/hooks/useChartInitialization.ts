/**
 * Hook for initializing and managing the chart instance
 */

import { useEffect, useRef, type RefObject } from "react";
import {
  createChart,
  type IChartApi,
  type ISeriesApi,
  CrosshairMode,
  ColorType,
  CandlestickSeries,
  LineSeries,
  AreaSeries,
  type UTCTimestamp,
  type BusinessDay,
} from "lightweight-charts";
import { ChartType, type Tool } from "../types";
import { useChartTheme } from "./useChartTheme";

interface UseChartInitializationProps {
  wrapRef: RefObject<HTMLDivElement>;
  chartType: ChartType;
  tool: Tool;
  isAutoScale: boolean;
  onChartReady: (ready: boolean) => void;
  onChartCreated: (chart: IChartApi | null) => void;
  onSeriesCreated: (series: ISeriesApi<"Candlestick"> | ISeriesApi<"Line"> | ISeriesApi<"Area"> | null) => void;
  onCrosshairMove: (param: any) => void;
  onVisibleTimeRangeChange: (logicalRange: any) => void;
  tickMarkFormatter: (time: any, tickMarkType: any, locale: string) => string;
}

export function useChartInitialization({
  wrapRef,
  chartType,
  tool,
  isAutoScale,
  onChartReady,
  onChartCreated,
  onSeriesCreated,
  onCrosshairMove,
  onVisibleTimeRangeChange,
  tickMarkFormatter,
}: UseChartInitializationProps) {
  const { theme, themeStyles } = useChartTheme();
  const crosshairUnsubscribeRef = useRef<(() => void) | null>(null);
  const timeRangeUnsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    // Remove existing chart if present
    const existingChart = wrap.querySelector("canvas");
    if (existingChart) {
      existingChart.remove();
    }

    onChartReady(false);

    // Prevent browser zoom when mouse is over chart area
    const globalWheelHandler = (e: WheelEvent) => {
      const target = e.target as HTMLElement;
      const chartContainer = wrap.closest('[data-chart-container]');
      const isOverChart = wrap.contains(target) || chartContainer?.contains(target) || target.closest('[data-chart-container]');

      if (isOverChart) {
        e.preventDefault();
      }
    };

    document.addEventListener('wheel', globalWheelHandler, { passive: false, capture: true });

    // Get container dimensions
    const getContainerSize = () => {
      const rect = wrap.getBoundingClientRect();
      const computedStyle = window.getComputedStyle(wrap);
      const parent = wrap.parentElement;
      const parentRect = parent ? parent.getBoundingClientRect() : null;

      const width = rect.width ||
        wrap.clientWidth ||
        (parentRect ? parentRect.width : 0) ||
        Number.parseInt(computedStyle.width) ||
        800;
      const height = rect.height ||
        wrap.clientHeight ||
        (parentRect ? parentRect.height : 0) ||
        Number.parseInt(computedStyle.height) ||
        480;

      return {
        width: Math.max(320, Math.floor(width)),
        height: Math.max(240, Math.floor(height))
      };
    };

    const initialSize = getContainerSize();
    const chart = createChart(wrap, {
      layout: {
        background: {
          type: ColorType.Solid,
          color: themeStyles.backgroundColor
        },
        textColor: themeStyles.textColor,
      },
      grid: {
        vertLines: {
          visible: true,
          color: themeStyles.gridColor,
          style: 2,
        },
        horzLines: {
          visible: true,
          color: themeStyles.gridColor,
          style: 2,
        },
      },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.1, bottom: 0.1 },
        autoScale: isAutoScale,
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
        tickMarkFormatter,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: themeStyles.crosshairColor,
          style: 2,
          width: 1,
        },
        horzLine: {
          color: themeStyles.crosshairColor,
          style: 2,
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
      width: initialSize.width,
      height: initialSize.height,
    });

    onChartCreated(chart);

    // Create chart series based on selected chart type
    const isDark = theme === "dark";
    let area: ISeriesApi<"Candlestick"> | ISeriesApi<"Line"> | ISeriesApi<"Area">;

    if (chartType === ChartType.Candlestick) {
      area = chart.addSeries(CandlestickSeries, {
        upColor: "#26a69a",
        downColor: "#ef5350",
        borderVisible: false,
        wickUpColor: "#26a69a",
        wickDownColor: "#ef5350",
        priceFormat: {
          type: "price",
          precision: 6,
          minMove: 0.000001,
        },
      });
    } else if (chartType === ChartType.Line) {
      area = chart.addSeries(LineSeries, {
        color: "#00D4FF",
        lineWidth: 2,
        priceFormat: {
          type: "price",
          precision: 6,
          minMove: 0.000001,
        },
      });
    } else {
      area = chart.addSeries(AreaSeries, {
        lineColor: "#00D4FF",
        topColor: isDark ? "rgba(0, 212, 255, 0.3)" : "rgba(0, 212, 255, 0.2)",
        bottomColor: isDark ? "rgba(0, 212, 255, 0.0)" : "rgba(0, 212, 255, 0.0)",
        lineWidth: 2,
        priceFormat: {
          type: "price",
          precision: 6,
          minMove: 0.000001,
        },
      });
    }

    onSeriesCreated(area);

    // Subscribe to crosshair events
    const unsubscribeCrosshair = chart.subscribeCrosshairMove(onCrosshairMove);
    if (typeof unsubscribeCrosshair === 'function') {
      crosshairUnsubscribeRef.current = unsubscribeCrosshair;
    }

    // Subscribe to visible time range changes
    const unsubscribeVisibleTimeRange = chart.timeScale().subscribeVisibleLogicalRangeChange(onVisibleTimeRangeChange);
    if (typeof unsubscribeVisibleTimeRange === 'function') {
      timeRangeUnsubscribeRef.current = unsubscribeVisibleTimeRange;
    }

    onChartReady(true);

    return () => {
      if (crosshairUnsubscribeRef.current) {
        try {
          crosshairUnsubscribeRef.current();
        } catch (e) {
          // Ignore errors during cleanup
        }
        crosshairUnsubscribeRef.current = null;
      }

      if (timeRangeUnsubscribeRef.current) {
        try {
          timeRangeUnsubscribeRef.current();
        } catch (e) {
          // Ignore errors during cleanup
        }
        timeRangeUnsubscribeRef.current = null;
      }

      document.removeEventListener('wheel', globalWheelHandler, { capture: true } as EventListenerOptions);

      try {
        if (chart) {
          chart.remove();
        }
      } catch (e) {
        // Chart may already be disposed, ignore
      }

      onChartCreated(null);
      onSeriesCreated(null);
      onChartReady(false);
    };
  }, [wrapRef, theme, chartType, tool, isAutoScale, themeStyles, tickMarkFormatter, onChartReady, onChartCreated, onSeriesCreated, onCrosshairMove, onVisibleTimeRangeChange]);
}

