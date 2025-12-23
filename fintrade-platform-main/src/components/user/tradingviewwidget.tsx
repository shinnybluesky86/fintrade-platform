import type React from "react";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  createChart,
  type IChartApi,
  type ISeriesApi,
  CrosshairMode,
  type UTCTimestamp,
  type BusinessDay,
  ColorType,
  CandlestickSeries,
  LineSeries,
  AreaSeries,
} from "lightweight-charts";
import {
  fetchMarketData,
  type IntervalKey,
  type Candle,
} from "../../services/api";
import { getMarketCategory, MarketCategory, isMarketClosed } from "../../utils/marketHours";
import { getSymbolPrecision } from "../../config/symbols";

import {
  ChartType,
  Tool,
  type Timeframe,
  INTERVALS,
  getTimeframeConfig,
  sampleCandles,
  convertCandlesToChartData,
  createUpdateData,
  getTimeFormatForRange,
  calculateEMA,
} from "./tradingview";
import {
  useChartTheme,
  useMobileDetection,
} from "./tradingview";
import {
  LeftToolbar,
  ChartContainer,
  BottomToolbar,
} from "./tradingview";

type Props = {
  symbol?: string;
  interval?: IntervalKey;
  autosize?: boolean;
  onSymbolChange?: (symbol: string) => void;
  currentPrice?: number | null;
};

const TradingViewWidget: React.FC<Props> = ({
  symbol = "EUR/USD",
  interval = "1",
  autosize = true,
  onSymbolChange,
  currentPrice: propCurrentPrice = null,
}) => {
  const mappedSymbol = useMemo(() => symbol, [symbol]);

  const { theme, themeStyles } = useChartTheme();
  const isMobile = useMobileDetection();

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const chartRef = useRef<IChartApi | null>(null);
  const areaRef = useRef<ISeriesApi<"Candlestick"> | ISeriesApi<"Line"> | ISeriesApi<"Area"> | null>(null);
  const emaRef = useRef<ISeriesApi<"Line"> | null>(null);
  const resizeObsRef = useRef<ResizeObserver | null>(null);
  const crosshairUnsubscribeRef = useRef<(() => void) | null>(null);
  const timeRangeUnsubscribeRef = useRef<(() => void) | null>(null);
  const visibleTimeRangeRef = useRef<{ from: number | null; to: number | null }>({ from: null, to: null });

  const lastFetchedCandlesRef = useRef<Candle[] | null>(null);
  const isUserZoomingRef = useRef<boolean>(false);
  const loadingMoreRef = useRef<boolean>(false);
  const isDraggingRef = useRef<boolean>(false);
  const lastMouseXRef = useRef<number>(0);
  const lastMouseYRef = useRef<number>(0);
  const isDraggingPriceScaleRef = useRef<boolean>(false);
  const isDraggingTimeScaleRef = useRef<boolean>(false);
  const dragStartPriceRef = useRef<number>(0);
  const dragStartTimeRef = useRef<number>(0);
  const lastWorkingPriceRef = useRef<number | null>(null);
  const latestPriceFromListRef = useRef<number | null>(null);
  const propCurrentPriceRef = useRef<number | null>(null);
  const hasRefetchedRef = useRef<boolean>(false);
  const fetchedTimeRangeRef = useRef<{ from: number; to: number } | null>(null);
  const isFetchingMoreDataRef = useRef<boolean>(false);
  const lastFridayPriceRef = useRef<number | null>(null); // Store last Friday price for non-crypto symbols

  const [tool, setTool] = useState<Tool>(Tool.Crosshair);
  const [chartType, setChartType] = useState<ChartType>(ChartType.Line);
  const [emaOn, setEmaOn] = useState(false);
  const [chartReady, setChartReady] = useState(false);
  const [selectedTimeframe, setSelectedTimeframe] = useState<Timeframe>("1D");

  const marketCategory = useMemo(() => getMarketCategory(mappedSymbol), [mappedSymbol]);
  const optimalInterval: IntervalKey = marketCategory === MarketCategory.CRYPTO ? "1" : interval;
  const [selectedInterval, setSelectedInterval] = useState<IntervalKey>(optimalInterval);

  const selectedTimeframeRef = useRef<Timeframe>("1D");
  const selectedIntervalRef = useRef<IntervalKey>(optimalInterval);
  const previousTimeframeRef = useRef<Timeframe>("1D");

  useEffect(() => {
    selectedTimeframeRef.current = selectedTimeframe;
    selectedIntervalRef.current = selectedInterval;
  }, [selectedTimeframe, selectedInterval]);

  useEffect(() => {
    if (marketCategory === MarketCategory.CRYPTO && selectedInterval !== "1") {
      setSelectedInterval("1");
    } else if (marketCategory !== MarketCategory.CRYPTO && selectedInterval === "1" && interval !== "1") {
      setSelectedInterval(interval);
    }
  }, [marketCategory, interval, selectedInterval]);
  const [isPercentageView, setIsPercentageView] = useState(false);
  const [isLogScale, setIsLogScale] = useState(false);
  const [isAutoScale, setIsAutoScale] = useState(true);
  const [showZoomHint, setShowZoomHint] = useState(true);

  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const [priceChange, setPriceChange] = useState<number>(0);
  const [priceChangePercent, setPriceChangePercent] = useState<number>(0);

  const [crosshairData, setCrosshairData] = useState<{
    price: number | null;
    time: string | null;
    x: number | null;
    y: number | null;
  }>({ price: null, time: null, x: null, y: null });

  const [drawings, setDrawings] = useState<any[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentDrawing, setCurrentDrawing] = useState<any>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    setChartReady(false);

    const globalWheelHandler = (e: WheelEvent) => {
      const target = e.target as HTMLElement;
      const chartContainer = wrap.closest('[data-chart-container]');
      const isOverChart = wrap.contains(target) || chartContainer?.contains(target) || target.closest('[data-chart-container]');

      if (isOverChart) {

        e.preventDefault();

      }
    };

    document.addEventListener('wheel', globalWheelHandler, { passive: false, capture: true });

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
          color: theme === "dark" ? "#0B1220" : "#FFFFFF"
        },
        textColor: theme === "dark" ? "#E5E7EB" : "#111827",
      },
      grid: {
        vertLines: {
          visible: true,
          color: theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
          style: 2,
        },
        horzLines: {
          visible: true,
          color: theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
          style: 2,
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
        rightOffset: 12, // Add padding on the right for better visibility of current price
        rightBarStaysOnScroll: true,
        barSpacing: 3,
        minBarSpacing: 2,
        fixLeftEdge: false,
        fixRightEdge: true, // Keep the right edge fixed to always show current price
        lockVisibleTimeRangeOnResize: true,
        timeVisible: true,

        tickMarkFormatter: (time: any, tickMarkType: any, locale: string) => {
          try {
            let timestamp: number;

            if (typeof time === 'number') {

              timestamp = time;
            } else if (time && typeof time === 'object' && 'year' in time) {

              const bd = time as BusinessDay;
              timestamp = Math.floor(Date.UTC(bd.year, bd.month - 1, bd.day, 0, 0, 0) / 1000);
            } else {
              return '';
            }
            const timestampMs = timestamp < 1e12 ? timestamp * 1000 : timestamp;
            const date = new Date(timestampMs);
            const year = date.getUTCFullYear();
            const month = date.getUTCMonth();
            const day = date.getUTCDate();
            const hours = date.getUTCHours();
            const minutes = date.getUTCMinutes();
            const seconds = date.getUTCSeconds();

            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

            const visibleRange = visibleTimeRangeRef.current;
            let timeSpanSeconds = 86400;
            if (visibleRange.from !== null && visibleRange.to !== null) {
              timeSpanSeconds = Math.abs(visibleRange.to - visibleRange.from);
            } else {

              try {
                const chart = chartRef.current;
                const series = areaRef.current;
                if (chart && series) {
                  const seriesData = series.data();
                  if (seriesData && seriesData.length > 0) {
                    // Get start and end time from the entire time series (first and last data points)
                    const firstPoint = seriesData[0];
                    const lastPoint = seriesData[seriesData.length - 1];

                    const fromPoint = firstPoint;
                    const toPoint = lastPoint;

                    if (fromPoint && toPoint) {
                      const fromTime = typeof fromPoint.time === 'number' ? fromPoint.time :
                        (typeof fromPoint.time === 'object' && 'year' in fromPoint.time
                          ? Math.floor(Date.UTC((fromPoint.time as BusinessDay).year, (fromPoint.time as BusinessDay).month - 1, (fromPoint.time as BusinessDay).day) / 1000)
                          : 0);
                      const toTime = typeof toPoint.time === 'number' ? toPoint.time :
                        (typeof toPoint.time === 'object' && 'year' in toPoint.time
                          ? Math.floor(Date.UTC((toPoint.time as BusinessDay).year, (toPoint.time as BusinessDay).month - 1, (toPoint.time as BusinessDay).day) / 1000)
                          : 0);
                      if (fromTime > 0 && toTime > 0) {
                        timeSpanSeconds = Math.abs(toTime - fromTime);
                      }
                    }
                  }
                }
              } catch (e) {

              }
            }

            const formatConfig = getTimeFormatForRange(timeSpanSeconds / 1000, tickMarkType);

            const isMajorTick = tickMarkType === 0 || tickMarkType === undefined;

            if (formatConfig.format === 'minutes') {

              if (isMajorTick) {
                return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
              } else {
                return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
              }
            } else if (formatConfig.format === 'hours') {

              if (isMajorTick && formatConfig.showDate) {
                return `${day} ${monthNames[month]} ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
              } else {
                return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
              }
            } else if (formatConfig.format === 'day') {

              if (formatConfig.showTime) {
                if (isMajorTick) {
                  return `${day} ${monthNames[month]} ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
                } else {
                  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
                }
              } else {
                return `${day} ${monthNames[month]}`;
              }
            } else if (formatConfig.format === 'month') {

              if (isMajorTick) {
                return `${day} ${monthNames[month]}`;
              } else {

                return `${day}`;
              }
            } else if (formatConfig.format === 'year') {

              if (isMajorTick) {
                return `${monthNames[month]} ${year}`;
              } else {
                return `${monthNames[month]}`;
              }
            } else {

              if (isMajorTick) {
                return `${monthNames[month]} ${year}`;
              } else {
                return `${monthNames[month]}`;
              }
            }

          } catch (e) {
            return '';
          }
        },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: theme === "dark" ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)",
          style: 2,
          width: 1,
        },
        horzLine: {
          color: theme === "dark" ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)",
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
    chartRef.current = chart;

    // Handle browser zoom and container resize
    const handleResize = () => {
      if (!chartRef.current || !wrap) return;
      
      const newSize = getContainerSize();
      chartRef.current.applyOptions({
        width: newSize.width,
        height: newSize.height,
      });
      
      // Force chart to fit content properly after resize
      setTimeout(() => {
        if (chartRef.current) {
          chartRef.current.timeScale().fitContent();
        }
      }, 0);
    };

    // ResizeObserver for container size changes (including browser zoom)
    if (typeof ResizeObserver !== 'undefined') {
      resizeObsRef.current = new ResizeObserver(() => {
        handleResize();
      });
      resizeObsRef.current.observe(wrap);
    }

    // Window resize listener as fallback
    window.addEventListener('resize', handleResize);

    const isDark = document.documentElement.classList.contains("dark");
    let area: ISeriesApi<"Candlestick"> | ISeriesApi<"Line"> | ISeriesApi<"Area">;

    const currentChartType = chartType;

    if (currentChartType === ChartType.Candlestick) {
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
    } else if (currentChartType === ChartType.Line) {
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
    areaRef.current = area;

    const unsubscribeCrosshair = chart.subscribeCrosshairMove((param) => {

      try {
        if (!chartRef.current || !areaRef.current) {
          return;
        }

        chartRef.current.timeScale();
      } catch (e) {

        return;
      }

      const rect = wrap.getBoundingClientRect();
      const chartContainer = wrap.parentElement;
      if (!chartContainer) return;

      let mouseX: number | null = null;
      let mouseY: number | null = null;
      let price: number | null = null;
      let timestamp: number | null = null;

      if (param.point !== undefined) {
        mouseX = param.point.x;
        mouseY = param.point.y;

        const data = param.seriesData.get(area);
        if (data && typeof data === 'object') {
          if ('close' in data && typeof (data as any).close === 'number') {
            price = (data as any).close;
          } else if ('value' in data && typeof (data as any).value === 'number') {
            price = (data as any).value;
          }
        }

        if (param.time) {
          if (typeof param.time === 'number') {
            timestamp = param.time;
          } else if (param.time && typeof param.time === 'object' && 'year' in param.time) {
            const bd = param.time as BusinessDay;
            timestamp = Math.floor(Date.UTC(bd.year, bd.month - 1, bd.day, 0, 0, 0) / 1000);
          }
        }
      }

      if (price === null && mouseY !== null) {
        try {
          const priceScale = chart.priceScale('right');
          if (priceScale) {
            const visibleRange = priceScale.getVisibleRange();
            if (visibleRange) {
              const chartHeight = rect.height;
              const normalizedY = (chartHeight - mouseY) / chartHeight;
              const priceRange = visibleRange.to - visibleRange.from;
              price = visibleRange.from + (priceRange * normalizedY);
            }
          }
        } catch (e) {
        }
      }

      if (timestamp === null && mouseX !== null) {
        try {
          const timeScale = chart.timeScale();
          const logicalIndex = timeScale.coordinateToLogical(mouseX);
          if (logicalIndex !== null && areaRef.current) {
            const seriesData = areaRef.current.data();
            if (seriesData && seriesData.length > 0) {
              const index = Math.max(0, Math.min(seriesData.length - 1, Math.floor(logicalIndex)));
              const point = seriesData[index];
              if (point) {
                if (typeof point.time === 'number') {
                  timestamp = point.time;
                } else if (point.time && typeof point.time === 'object' && 'year' in point.time) {
                  const bd = point.time as BusinessDay;
                  timestamp = Math.floor(Date.UTC(bd.year, bd.month - 1, bd.day, 0, 0, 0) / 1000);
                }
              }
            }
          }
          if (timestamp === null) {
            timestamp = Math.floor(Date.now() / 1000);
          }
        } catch (e) {
          timestamp = Math.floor(Date.now() / 1000);
        }
      }

      if (price !== null && timestamp !== null && mouseX !== null && mouseY !== null) {
        if ((propCurrentPriceRef.current !== null && propCurrentPriceRef.current !== undefined) || (latestPriceFromListRef.current !== null && areaRef.current)) {
          try {
            const seriesData = areaRef.current.data();
            if (seriesData && seriesData.length > 0) {
              const lastPoint = seriesData[seriesData.length - 1];
              const lastPointTime = typeof lastPoint.time === 'number'
                ? lastPoint.time
                : (lastPoint.time as any);

              if (timestamp !== null && Math.abs(timestamp - lastPointTime) < 300) {
                price = (propCurrentPriceRef.current !== null && propCurrentPriceRef.current !== undefined)
                  ? propCurrentPriceRef.current
                  : (latestPriceFromListRef.current ?? price);
              }
            }
          } catch (e) {
          }
        }

        const time = new Date(timestamp * 1000);

        let year = time.getUTCFullYear();
        let month = time.getUTCMonth();
        let day = time.getUTCDate();
        let hours = time.getUTCHours();
        let minutes = time.getUTCMinutes();
        let seconds = time.getUTCSeconds();

        const nowGMT = new Date(Date.now());
        const nowYear = nowGMT.getUTCFullYear();
        const nowMonth = nowGMT.getUTCMonth();
        const nowDay = nowGMT.getUTCDate();

        const timestampDateNum = Date.UTC(year, month, day);
        const currentDateNum = Date.UTC(nowYear, nowMonth, nowDay);

        if (timestampDateNum > currentDateNum) {
          year = nowYear;
          month = nowMonth;
          day = nowDay;
          hours = nowGMT.getUTCHours();
          minutes = nowGMT.getUTCMinutes();
          seconds = nowGMT.getUTCSeconds();
        }

        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const dateStr = `${monthNames[month]} ${day}, ${year}`;

        const timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        const timeString = `${dateStr} ${timeStr} GMT`;

        setCrosshairData({
          price,
          time: timeString,
          x: mouseX,
          y: mouseY
        });
      } else {
        setCrosshairData({ price: null, time: null, x: null, y: null });
      }
    });

    if (typeof unsubscribeCrosshair === 'function') {
      crosshairUnsubscribeRef.current = unsubscribeCrosshair;
    }

    const unsubscribeVisibleTimeRange = chart.timeScale().subscribeVisibleLogicalRangeChange((logicalRange) => {
      try {
        if (logicalRange && logicalRange.from !== null && logicalRange.to !== null && areaRef.current) {

          const series = areaRef.current;
          const seriesData = series.data();
          if (seriesData && seriesData.length > 0) {
            const fromIndex = Math.max(0, Math.floor(logicalRange.from));
            const toIndex = Math.min(seriesData.length - 1, Math.ceil(logicalRange.to));

            const fromPoint = seriesData[fromIndex];
            const toPoint = seriesData[toIndex];

            if (fromPoint && toPoint) {
              const fromTs = typeof fromPoint.time === 'number' ? fromPoint.time :
                (typeof fromPoint.time === 'object' && 'year' in fromPoint.time
                  ? Math.floor(Date.UTC((fromPoint.time as BusinessDay).year, (fromPoint.time as BusinessDay).month - 1, (fromPoint.time as BusinessDay).day) / 1000)
                  : null);
              const toTs = typeof toPoint.time === 'number' ? toPoint.time :
                (typeof toPoint.time === 'object' && 'year' in toPoint.time
                  ? Math.floor(Date.UTC((toPoint.time as BusinessDay).year, (toPoint.time as BusinessDay).month - 1, (toPoint.time as BusinessDay).day) / 1000)
                  : null);

              if (fromTs !== null && toTs !== null) {
                visibleTimeRangeRef.current = { from: fromTs, to: toTs };

                const fetchedRange = fetchedTimeRangeRef.current;
                if (fetchedRange && !isFetchingMoreDataRef.current) {
                  const needsOlderData = fromTs < fetchedRange.from;
                  const needsNewerData = toTs > fetchedRange.to;

                  if (needsOlderData || needsNewerData) {

                    const config = getTimeframeConfig(selectedTimeframe, selectedInterval);

                    if (needsOlderData) {
                      isFetchingMoreDataRef.current = true;
                      loadingMoreRef.current = true;

                      fetchMarketData(mappedSymbol, [], config.interval)
                        .then((newData) => {
                          if (newData.candles && newData.candles.length > 0) {

                            lastFetchedCandlesRef.current = newData.candles;

                            const isCryptoSymbol = getMarketCategory(mappedSymbol) === MarketCategory.CRYPTO;
                            let filteredCandles = newData.candles;
                            if (!isCryptoSymbol) {
                              filteredCandles = newData.candles.filter((c) => {
                                const num = typeof c.time === 'number' ? c.time : 0;
                                const sec = num > 1_000_000_000_000 ? Math.floor(num / 1000) : num;
                                if (sec) {
                                  const candleDate = new Date(sec * 1000);
                                  const dayOfWeek = candleDate.getUTCDay();
                                  return dayOfWeek >= 1 && dayOfWeek <= 5;
                                }
                                return true;
                              });
                            }

                            const MAX_CHART_POINTS = 2000;
                            const sampledCandles = sampleCandles(filteredCandles, MAX_CHART_POINTS);
                            const chartData = convertCandlesToChartData(sampledCandles, chartType);

                            series.setData(chartData);

                            const firstCandle = newData.candles[0];
                            const lastCandle = newData.candles[newData.candles.length - 1];
                            const firstTime = typeof firstCandle.time === 'number' ? firstCandle.time :
                              (typeof firstCandle.time === 'object' && 'year' in firstCandle.time
                                ? Math.floor(Date.UTC((firstCandle.time as BusinessDay).year, (firstCandle.time as BusinessDay).month - 1, (firstCandle.time as BusinessDay).day) / 1000)
                                : Math.floor(Date.now() / 1000));
                            const lastTime = typeof lastCandle.time === 'number' ? lastCandle.time :
                              (typeof lastCandle.time === 'object' && 'year' in lastCandle.time
                                ? Math.floor(Date.UTC((lastCandle.time as BusinessDay).year, (lastCandle.time as BusinessDay).month - 1, (lastCandle.time as BusinessDay).day) / 1000)
                                : Math.floor(Date.now() / 1000));

                            fetchedTimeRangeRef.current = { from: firstTime, to: lastTime };

                            setTimeout(() => {
                              try {
                                chart.timeScale().setVisibleLogicalRange(logicalRange);
                              } catch (e) {

                              }
                            }, 100);

                            if (import.meta.env.DEV) {
                              console.log(`📊 Chart: Fetched additional ${newData.candles.length} candles (pan left/zoom out)`);
                            }
                          }
                        })
                        .catch((error) => {
                          if (import.meta.env.DEV) {
                            console.warn("Error fetching more data:", error);
                          }
                        })
                        .finally(() => {
                          isFetchingMoreDataRef.current = false;
                          loadingMoreRef.current = false;
                        });
                    }
                  }
                }

                try {
                  chart.timeScale().applyOptions({});
                } catch (e) {

                }
              }
            }
          }
        }
      } catch (e) {

      }
    });

    if (typeof unsubscribeVisibleTimeRange === 'function') {
      timeRangeUnsubscribeRef.current = unsubscribeVisibleTimeRange;
    }

    setChartReady(true);

    const handleWrapMouseMove = (e: MouseEvent) => {
      if (!chartRef.current || !areaRef.current) return;

      try {
        const rect = wrap.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        if (mouseX < 0 || mouseX > rect.width || mouseY < 0 || mouseY > rect.height) {
          return;
        }

        let price: number | null = null;
        let timestamp: number | null = null;

        try {
          const priceScale = chart.priceScale('right');
          if (priceScale) {
            const visibleRange = priceScale.getVisibleRange();
            if (visibleRange) {
              const chartHeight = rect.height;
              const normalizedY = (chartHeight - mouseY) / chartHeight;
              const priceRange = visibleRange.to - visibleRange.from;
              price = visibleRange.from + (priceRange * normalizedY);
            }
          }
        } catch (e) {
        }

        try {
          const timeScale = chart.timeScale();
          const logicalIndex = timeScale.coordinateToLogical(mouseX);
          if (logicalIndex !== null && areaRef.current) {
            const seriesData = areaRef.current.data();
            if (seriesData && seriesData.length > 0) {
              const index = Math.max(0, Math.min(seriesData.length - 1, Math.floor(logicalIndex)));
              const point = seriesData[index];
              if (point) {
                if (typeof point.time === 'number') {
                  timestamp = point.time;
                } else if (point.time && typeof point.time === 'object' && 'year' in point.time) {
                  const bd = point.time as BusinessDay;
                  timestamp = Math.floor(Date.UTC(bd.year, bd.month - 1, bd.day, 0, 0, 0) / 1000);
                }
              }
            }
          }
          if (timestamp === null) {
            timestamp = Math.floor(Date.now() / 1000);
          }
        } catch (e) {
          timestamp = Math.floor(Date.now() / 1000);
        }

        if (price !== null && timestamp !== null) {
          const time = new Date(timestamp * 1000);
          let year = time.getUTCFullYear();
          let month = time.getUTCMonth();
          let day = time.getUTCDate();
          let hours = time.getUTCHours();
          let minutes = time.getUTCMinutes();
          let seconds = time.getUTCSeconds();

          const nowGMT = new Date(Date.now());
          const nowYear = nowGMT.getUTCFullYear();
          const nowMonth = nowGMT.getUTCMonth();
          const nowDay = nowGMT.getUTCDate();

          const timestampDateNum = Date.UTC(year, month, day);
          const currentDateNum = Date.UTC(nowYear, nowMonth, nowDay);

          if (timestampDateNum > currentDateNum) {
            year = nowYear;
            month = nowMonth;
            day = nowDay;
            hours = nowGMT.getUTCHours();
            minutes = nowGMT.getUTCMinutes();
            seconds = nowGMT.getUTCSeconds();
          }

          const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          const dateStr = `${monthNames[month]} ${day}, ${year}`;
          const timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
          const timeString = `${dateStr} ${timeStr} GMT`;

          setCrosshairData({
            price,
            time: timeString,
            x: mouseX,
            y: mouseY
          });
        }
      } catch (e) {
      }
    };

    wrap.addEventListener('mousemove', handleWrapMouseMove);

    return () => {

      wrap.removeEventListener('mousemove', handleWrapMouseMove);

      if (crosshairUnsubscribeRef.current) {
        try {
          crosshairUnsubscribeRef.current();
        } catch (e) {

        }
        crosshairUnsubscribeRef.current = null;
      }

      if (timeRangeUnsubscribeRef.current) {
        try {
          timeRangeUnsubscribeRef.current();
        } catch (e) {

        }
        timeRangeUnsubscribeRef.current = null;
      }

      document.removeEventListener('wheel', globalWheelHandler, { capture: true } as EventListenerOptions);
      window.removeEventListener('resize', handleResize);
      resizeObsRef.current?.disconnect();
      resizeObsRef.current = null;

      setCrosshairData({ price: null, time: null, x: null, y: null });

      try {
        if (chartRef.current) {
          chart.remove();
        }
      } catch (e) {

      }

      chartRef.current = null;
      areaRef.current = null;
      emaRef.current = null;
      setChartReady(false);
    };
  }, [autosize, mappedSymbol, theme, tool, isAutoScale, chartType]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (e: WheelEvent) => {

      e.preventDefault();
      e.stopPropagation();

      setShowZoomHint(false);

      const chart = chartRef.current;
      if (!chart) return;

      const rect = wrapRef.current?.getBoundingClientRect();
      if (!rect) return;

      const mouseX = e.clientX - rect.left;
      const isCtrlOrCmd = e.ctrlKey || e.metaKey;
      const isShift = e.shiftKey;

      const isOverPriceScale = mouseX > rect.width - 60;
      const isAlt = e.altKey;

      if (!isAlt) {

        if (isOverPriceScale) {

          const priceScale = chart.priceScale('right');
          const visiblePriceRange = priceScale.getVisibleRange();

          if (visiblePriceRange) {
            const zoomFactor = e.deltaY > 0 ? 1.15 : 0.85;
            const center = (visiblePriceRange.from + visiblePriceRange.to) / 2;
            const newLength = (visiblePriceRange.to - visiblePriceRange.from) * zoomFactor;

            priceScale.applyOptions({ autoScale: false });
            priceScale.setVisibleRange({
              from: Math.max(0, center - newLength / 2),
              to: center + newLength / 2,
            });
          }
        } else {

          const timeScale = chart.timeScale();
          const range = timeScale.getVisibleLogicalRange();

          if (!range) return;

          const zoomFactor = e.deltaY > 0 ? 1.2 : 0.8;

          try {
            const mouseLogicalIndex = timeScale.coordinateToLogical(mouseX);

            if (mouseLogicalIndex !== null && mouseLogicalIndex !== undefined) {
              const currentRange = range.to - range.from;
              const newRange = currentRange * zoomFactor;
              const mousePosInRange = (mouseLogicalIndex - range.from) / currentRange;

              const newFrom = mouseLogicalIndex - (newRange * mousePosInRange);
              const newTo = mouseLogicalIndex + (newRange * (1 - mousePosInRange));
              const totalCandles = lastFetchedCandlesRef.current?.length || 0;

              timeScale.setVisibleLogicalRange({
                from: Math.max(0, Math.min(newFrom, totalCandles - 1)),
                to: Math.min(totalCandles || range.to, Math.max(newTo, newFrom + 1)),
              });
            } else {
              const center = (range.from + range.to) / 2;
              const newLength = (range.to - range.from) * zoomFactor;
              const totalCandles = lastFetchedCandlesRef.current?.length || 0;

              timeScale.setVisibleLogicalRange({
                from: Math.max(0, center - newLength / 2),
                to: Math.min(totalCandles || range.to, center + newLength / 2),
              });
            }
          } catch (error) {
            const center = (range.from + range.to) / 2;
            const newLength = (range.to - range.from) * zoomFactor;
            const totalCandles = lastFetchedCandlesRef.current?.length || 0;

            timeScale.setVisibleLogicalRange({
              from: Math.max(0, center - newLength / 2),
              to: Math.min(totalCandles || range.to, center + newLength / 2),
            });
          }
        }
      } else {

        const timeScale = chart.timeScale();
        const range = timeScale.getVisibleLogicalRange();

        if (!range) return;

        const totalCandles = lastFetchedCandlesRef.current?.length || 0;
        const scrollSpeed = 5;

        const scrollDirection = e.deltaY > 0 ? 1 : -1;
        const scrollAmount = scrollSpeed * scrollDirection;

        const newFrom = Math.max(0, Math.min(range.from + scrollAmount, totalCandles - 1));
        const newTo = Math.min(totalCandles, Math.max(range.to + scrollAmount, newFrom + 1));

        timeScale.setVisibleLogicalRange({
          from: newFrom,
          to: newTo,
        });
      }
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      canvas.removeEventListener('wheel', handleWheel);
    };
  }, [chartReady, tool]);

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;

        const canvas = canvasRef.current;
        if (canvas) {
          canvas.style.cursor = tool === Tool.None || tool === Tool.Crosshair ? 'grab' : 'crosshair';
        }
      }
    };

    document.addEventListener('mouseup', handleGlobalMouseUp);

    return () => {
      document.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [tool]);

  const timeframeConfig = useMemo(() => getTimeframeConfig(selectedTimeframe, selectedInterval), [selectedTimeframe, selectedInterval]);

  const { data: marketData, isLoading: isMarketDataLoading, error: marketDataError, refetch: refetchMarketData } = useQuery({
    queryKey: ['marketData', mappedSymbol, selectedTimeframe, selectedInterval],
    queryFn: async () => {
      if (import.meta.env.DEV) {
        console.log(`📊 Chart: Fetching candles for ${mappedSymbol}, interval: ${selectedInterval}, timeframe: ${selectedTimeframe}`);
      }

      const config = getTimeframeConfig(selectedTimeframe, selectedInterval);
      
      // Ensure mappedSymbol has a value before fetching
      if (!mappedSymbol || mappedSymbol.trim() === "") {
        throw new Error("Symbol is required to fetch market data");
      }
      
      const data = await fetchMarketData(mappedSymbol, [], config.interval);

      if (data.candles && data.candles.length > 0) {
        const firstCandle = data.candles[0];
        const lastCandle = data.candles[data.candles.length - 1];

        const firstTime = typeof firstCandle.time === 'number'
          ? firstCandle.time
          : (typeof firstCandle.time === 'object' && 'year' in firstCandle.time
            ? Math.floor(Date.UTC((firstCandle.time as BusinessDay).year, (firstCandle.time as BusinessDay).month - 1, (firstCandle.time as BusinessDay).day) / 1000)
            : Math.floor(Date.now() / 1000));

        const lastTime = typeof lastCandle.time === 'number'
          ? lastCandle.time
          : (typeof lastCandle.time === 'object' && 'year' in lastCandle.time
            ? Math.floor(Date.UTC((lastCandle.time as BusinessDay).year, (lastCandle.time as BusinessDay).month - 1, (lastCandle.time as BusinessDay).day) / 1000)
            : Math.floor(Date.now() / 1000));

        fetchedTimeRangeRef.current = { from: firstTime, to: lastTime };
      }

      if (import.meta.env.DEV) {
        console.log(`✅ Chart: Received ${data.candles?.length || 0} candles for ${mappedSymbol}`);
      }
      return data;
    },
    staleTime: 30000,
    refetchInterval: false,
    enabled: !!mappedSymbol && mappedSymbol.trim() !== "",
    retry: 2,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  useEffect(() => {
    if (marketDataError && import.meta.env.DEV) {
      console.error(`❌ Chart: Error loading candles for ${mappedSymbol}:`, marketDataError);
    }
    if (isMarketDataLoading && import.meta.env.DEV) {
      console.log(`⏳ Chart: Loading candles for ${mappedSymbol}...`);
    }

    if (marketData && (!marketData.candles || marketData.candles.length === 0) && import.meta.env.DEV) {
      console.warn(`⚠️ Chart: API returned data but no candles for ${mappedSymbol}. Current price: ${marketData.currentPrice || 'N/A'}`);
      console.warn(`⚠️ This usually means: 1) Backend API failed silently, 2) Data source unavailable, 3) Symbol not supported, or 4) Limit too high`);
    }
  }, [marketDataError, isMarketDataLoading, mappedSymbol, marketData]);

  useEffect(() => {
    if (!chartReady) return;

    const series = areaRef.current;
    const chart = chartRef.current;

    if (!series || !chart) return;

    try {

      chart.timeScale();
    } catch (e) {

      return;
    }

    if (marketData && marketData.candles && marketData.candles.length > 0) {
      if (import.meta.env.DEV) {
        console.log(`📊 Chart: Loading ${marketData.candles.length} candles for ${mappedSymbol}`);
      }

      const processedCandles = marketData.candles;

      const isCryptoSymbol = getMarketCategory(mappedSymbol) === MarketCategory.CRYPTO;

      let filteredCandles = processedCandles;
      if (!isCryptoSymbol) {

        filteredCandles = processedCandles.filter((c) => {
          const num = typeof c.time === 'number' ? c.time : 0;
          const sec = num > 1_000_000_000_000 ? Math.floor(num / 1000) : num;
          if (sec) {
            const candleDate = new Date(sec * 1000);
            const dayOfWeek = candleDate.getUTCDay();
            return dayOfWeek >= 1 && dayOfWeek <= 5;
          }
          return true;
        });
      }

      const MAX_CHART_POINTS = 2000;
      const sampledCandles = sampleCandles(filteredCandles, MAX_CHART_POINTS);
      if (sampledCandles.length !== filteredCandles.length && import.meta.env.DEV) {
        console.log(`📊 Chart: Sampled ${filteredCandles.length} → ${sampledCandles.length} candles for optimal performance`);
      }

      lastFetchedCandlesRef.current = filteredCandles;

      try {

        const chartData = convertCandlesToChartData(sampledCandles, chartType);
        series.setData(chartData);
        try {
          chart.timeScale().fitContent();
        } catch {}

        if (sampledCandles.length > 0) {
          try {
            const timeScale = chart.timeScale();
            const totalCandles = sampledCandles.length;

            const now = Math.floor(Date.now() / 1000);
            let millisecondsAgo = 0;

            switch (selectedTimeframe) {
              case "1D":
                millisecondsAgo = 24 * 60 * 60 * 1000;
                break;
              case "5D":
                millisecondsAgo = 5 * 24 * 60 * 60 * 1000;
                break;
              case "1M":
                millisecondsAgo = 30 * 24 * 60 * 60 * 1000;
                break;
              case "3M":
                millisecondsAgo = 90 * 24 * 60 * 60 * 1000;
                break;
              case "6M":
                millisecondsAgo = 180 * 24 * 60 * 60 * 1000;
                break;
              case "1Y":
                millisecondsAgo = 365 * 24 * 60 * 60 * 1000;
                break;
              case "5Y":
                millisecondsAgo = 5 * 365 * 24 * 60 * 60 * 1000;
                break;
              default:
                millisecondsAgo = 24 * 60 * 60 * 1000;
            }

            const startTime = now - Math.floor(millisecondsAgo / 1000);

            let toIndex = totalCandles - 1;
            const lastCandle = sampledCandles[toIndex];
            const lastCandleTime = typeof lastCandle.time === 'number'
              ? (lastCandle.time > 1_000_000_000_000 ? Math.floor(lastCandle.time / 1000) : lastCandle.time)
              : (typeof lastCandle.time === 'object' && 'year' in lastCandle.time
                ? Math.floor(Date.UTC((lastCandle.time as BusinessDay).year, (lastCandle.time as BusinessDay).month - 1, (lastCandle.time as BusinessDay).day) / 1000)
                : now);

            let fromIndex = 0;
            for (let i = 0; i < sampledCandles.length; i++) {
              const candle = sampledCandles[i];
              const candleTime = typeof candle.time === 'number'
                ? (candle.time > 1_000_000_000_000 ? Math.floor(candle.time / 1000) : candle.time)
                : (typeof candle.time === 'object' && 'year' in candle.time
                  ? Math.floor(Date.UTC((candle.time as BusinessDay).year, (candle.time as BusinessDay).month - 1, (candle.time as BusinessDay).day) / 1000)
                  : 0);

              if (candleTime >= startTime) {
                fromIndex = i;
                break;
              }
            }

            fromIndex = Math.max(0, Math.min(fromIndex, totalCandles - 1));
            toIndex = Math.max(fromIndex, Math.min(toIndex, totalCandles - 1));

            // Only set visible range if timeframe changed or if there's no existing range
            // This prevents unwanted zoom when data is refetched via useQuery or during drag
            const timeframeChanged = previousTimeframeRef.current !== selectedTimeframe;
            const currentRange = timeScale.getVisibleLogicalRange();
            const hasExistingRange = currentRange && currentRange.from !== null && currentRange.to !== null;
            const isUserDragging = isDraggingRef.current;

            const isInitialLoad =
              visibleTimeRangeRef.current.from === null && visibleTimeRangeRef.current.to === null;

            if ((timeframeChanged || !hasExistingRange || isInitialLoad) && !isUserDragging) {
              // Always position chart to show current price on the right edge
              // Calculate how many candles to show based on timeframe
              const toLogical = totalCandles - 1; // Last candle (current price)
              const fromLogical = Math.max(0, toIndex - (toIndex - fromIndex)); // Show the timeframe range
              
              timeScale.setVisibleLogicalRange({ 
                from: fromLogical, 
                to: toLogical 
              });
              
              // Scroll to show the latest data on the right edge
              setTimeout(() => {
                try {
                  timeScale.scrollToRealTime();
                } catch (e) {
                  // If scrollToRealTime fails, ensure we're at the right edge
                  timeScale.scrollToPosition(0, false);
                }
              }, 50);
              
              isUserZoomingRef.current = true;
            } else {
              // Preserve current zoom level when data updates or during drag
              isUserZoomingRef.current = false;
            }

            previousTimeframeRef.current = selectedTimeframe;

            try {
              const visibleLogicalRange = timeScale.getVisibleLogicalRange();
              if (visibleLogicalRange && visibleLogicalRange.from !== null && visibleLogicalRange.to !== null && series) {
                const seriesData = series.data();
                if (seriesData && seriesData.length > 0) {
                  // Get start and end time from the entire time series (first and last data points)
                  const fromPoint = seriesData[0];
                  const toPoint = seriesData[seriesData.length - 1];

                  if (fromPoint && toPoint) {
                    const fromTs = typeof fromPoint.time === 'number' ? fromPoint.time :
                      (typeof fromPoint.time === 'object' && 'year' in fromPoint.time
                        ? Math.floor(Date.UTC((fromPoint.time as BusinessDay).year, (fromPoint.time as BusinessDay).month - 1, (fromPoint.time as BusinessDay).day) / 1000)
                        : null);
                    const toTs = typeof toPoint.time === 'number' ? toPoint.time :
                      (typeof toPoint.time === 'object' && 'year' in toPoint.time
                        ? Math.floor(Date.UTC((toPoint.time as BusinessDay).year, (toPoint.time as BusinessDay).month - 1, (toPoint.time as BusinessDay).day) / 1000)
                        : null);

                    if (fromTs !== null && toTs !== null) {
                      visibleTimeRangeRef.current = { from: fromTs, to: toTs };
                    }
                  }
                }
              }
            } catch (e) {

            }
          } catch (e) {

            try {
              chart.timeScale().fitContent();
            } catch (fitError) {
              if (import.meta.env.DEV) {
                console.warn("Failed to set chart visible range:", fitError);
              }
            }
          }
        }

        const seriesData = series.data();
        if (seriesData && seriesData.length > 0) {
          const lastPoint = seriesData[seriesData.length - 1] as any;
          if (lastPoint && ('close' in lastPoint || 'value' in lastPoint)) {
            // ALWAYS use propCurrentPrice (from price list) as the source of truth for displayed price
            // This ensures the chart price always matches the price list
            const marketClosed = isMarketClosed(mappedSymbol);
            let priceFromList = propCurrentPrice !== null && propCurrentPrice !== undefined
              ? propCurrentPrice
              : propCurrentPriceRef.current;
            
            // For non-crypto on weekends: use last Friday price
            if (marketClosed && lastFridayPriceRef.current !== null) {
              priceFromList = lastFridayPriceRef.current;
            } else if (!marketClosed && priceFromList !== null) {
              // Store as last Friday price during weekdays
              lastFridayPriceRef.current = priceFromList;
            }
            
            const priceFromCandle = lastPoint.close || lastPoint.value;

            // Use price from list if available, otherwise fall back to candle price
            const latestPrice = (priceFromList !== null && priceFromList !== undefined)
              ? priceFromList
              : priceFromCandle;

            const minReasonablePrice = 0.000001;
            const maxReasonablePrice = 10000000;

            if (latestPrice > minReasonablePrice && latestPrice <= maxReasonablePrice && isFinite(latestPrice)) {
              // Calculate change from previous candle, but always display price from list
              const previous = seriesData.length > 1 && (seriesData[seriesData.length - 2] as any)?.close
                ? (seriesData[seriesData.length - 2] as any).close
                : latestPrice;
              const change = latestPrice - previous;
              const changePercent = previous > 0 ? (change / previous) * 100 : 0;

              // Always set the price from the list when available
              setCurrentPrice(latestPrice);
              setPriceChange(change);
              setPriceChangePercent(changePercent);

              // If we have a price from the list, update the last candle point to match
              // But don't update on weekends for non-crypto (keep frozen at last Friday price)
              if (priceFromList !== null && priceFromList !== undefined && priceFromList !== priceFromCandle && !marketClosed) {
                try {
                  const now = Math.floor(Date.now() / 1000) as UTCTimestamp;
                  const lastPointTime = typeof lastPoint.time === 'number'
                    ? lastPoint.time
                    : (typeof lastPoint.time === 'object' && 'year' in lastPoint.time
                      ? Math.floor(Date.UTC((lastPoint.time as BusinessDay).year, (lastPoint.time as BusinessDay).month - 1, (lastPoint.time as BusinessDay).day) / 1000)
                      : now);

                  const updateData = createUpdateData(
                    (now >= lastPointTime ? now : lastPointTime) as UTCTimestamp,
                    priceFromList,
                    chartType,
                    lastPoint
                  );
                  series.update(updateData);
                } catch (e) {
                  if (import.meta.env.DEV) {
                    console.warn("Chart: Error syncing last candle with price list:", e);
                  }
                }
              }
            }
          }
        }
      } catch (error) {
        if (import.meta.env.DEV) {
          console.warn("Chart data error:", error);
        }
      }
    } else if (marketData && (!marketData.candles || marketData.candles.length === 0)) {

      if (import.meta.env.DEV) {
        console.warn(`⚠️ Chart: No candles available for ${mappedSymbol}. Current price: ${marketData.currentPrice}`);
      }

      // Prioritize propCurrentPrice (from price list) over marketData.currentPrice
      const marketClosed = isMarketClosed(mappedSymbol);
      let priceToUse = (propCurrentPrice !== null && propCurrentPrice !== undefined)
        ? propCurrentPrice
        : (marketData.currentPrice || null);
      
      // For non-crypto on weekends: use last Friday price
      if (marketClosed && lastFridayPriceRef.current !== null) {
        priceToUse = lastFridayPriceRef.current;
      } else if (!marketClosed && priceToUse !== null) {
        // Store as last Friday price during weekdays
        lastFridayPriceRef.current = priceToUse;
      }

      if (priceToUse && priceToUse > 0) {
        try {
          const now = Math.floor(Date.now() / 1000) as UTCTimestamp;
          const singlePoint = chartType === ChartType.Candlestick
            ? {
              time: now,
              open: priceToUse,
              high: priceToUse,
              low: priceToUse,
              close: priceToUse,
            }
            : {
              time: now,
              value: priceToUse,
            };

          series.setData([singlePoint]);
          setCurrentPrice(priceToUse);

          try {
            const timeScale = chart.timeScale();
            timeScale.setVisibleLogicalRange({ from: 0, to: 1 });
          } catch (e) {

          }
        } catch (error) {
          if (import.meta.env.DEV) {
            console.warn("Chart: Error creating single point from currentPrice:", error);
          }
        }
      }
    }

    if (emaOn && marketData && marketData.candles && marketData.candles.length > 0) {
      applyEMA(true);
    }
  }, [marketData, chartReady, emaOn, selectedTimeframe, mappedSymbol, chartType, propCurrentPrice]);

  // Reset last Friday price when symbol changes
  useEffect(() => {
    lastFridayPriceRef.current = null;
  }, [mappedSymbol]);

  // Update ref immediately when propCurrentPrice changes (even before chart is ready)
  useEffect(() => {
    propCurrentPriceRef.current = propCurrentPrice ?? null;
  }, [propCurrentPrice]);

  useEffect(() => {
    if (!chartReady || propCurrentPrice === null || propCurrentPrice === undefined) return;

    const series = areaRef.current;
    const chart = chartRef.current;

    if (!series || !chart) return;

    try {
      chart.timeScale();
    } catch (e) {
      return;
    }

    const precision = getSymbolPrecision(mappedSymbol);
    const marketClosed = isMarketClosed(mappedSymbol);

    const minReasonablePrice = 0.000001;
    const maxReasonablePrice = 10000000;

    if (propCurrentPrice <= minReasonablePrice || propCurrentPrice > maxReasonablePrice || !isFinite(propCurrentPrice)) {
      if (import.meta.env.DEV) {
        console.warn(`⚠️ Chart: Invalid price ${propCurrentPrice} for ${mappedSymbol} (precision: ${precision})`);
      }
      return;
    }

    // For non-crypto on weekends: use last Friday price and don't update chart
    if (marketClosed) {
      // Use stored last Friday price if available
      if (lastFridayPriceRef.current !== null) {
        // Don't update chart on weekends - keep it frozen at last Friday price
        return;
      } else {
        // Store current price as last Friday price if we don't have one yet
        lastFridayPriceRef.current = propCurrentPrice;
        latestPriceFromListRef.current = propCurrentPrice;
      }
    } else {
      // For weekdays or crypto: update normally and store as last Friday price
      lastFridayPriceRef.current = propCurrentPrice;
      latestPriceFromListRef.current = propCurrentPrice;
    }

    // On weekends for non-crypto, don't update the chart
    if (marketClosed) {
      return;
    }

    const seriesData = series.data();
    if (seriesData && seriesData.length > 0) {
      const lastPoint = seriesData[seriesData.length - 1] as any;
      const lastPointTime = typeof lastPoint.time === 'number'
        ? lastPoint.time
        : (typeof lastPoint.time === 'object' && 'year' in lastPoint.time
          ? Math.floor(Date.UTC((lastPoint.time as BusinessDay).year, (lastPoint.time as BusinessDay).month - 1, (lastPoint.time as BusinessDay).day) / 1000)
          : Math.floor(Date.now() / 1000));

      const now = Math.floor(Date.now() / 1000);
      const newTime = now as UTCTimestamp;

      const prevPrice = lastPoint?.close || lastPoint?.value || propCurrentPrice;
      const change = propCurrentPrice - prevPrice;
      const changePercent = prevPrice > 0 ? (change / prevPrice) * 100 : 0;

      setCurrentPrice(propCurrentPrice);
      setPriceChange(change);
      setPriceChangePercent(changePercent);

      try {
        // ✅ CRITICAL FIX: Only update the candle timestamp if we're past the last candle's time
        // This prevents historical data from being overwritten with the current time
        // If we're still in the same candle period, keep the original timestamp
        const timeToUse = newTime >= lastPointTime ? newTime : lastPointTime;
        
        const updateData = createUpdateData(timeToUse as UTCTimestamp, propCurrentPrice, chartType, lastPoint);
        series.update(updateData);
      } catch (e) {
        if (import.meta.env.DEV) {
          console.warn("Chart: Error updating with live price:", e);
        }
      }
    } else {

      setCurrentPrice(propCurrentPrice);
      setPriceChange(0);
      setPriceChangePercent(0);
    }
  }, [propCurrentPrice, chartReady, mappedSymbol, chartType]);

  function applyEMA(forceOn?: boolean) {
    const chart = chartRef.current;
    const area = areaRef.current;
    if (!chart || !area) return;

    const turningOn = forceOn ?? !emaOn;

    if (turningOn) {
      const cs = lastFetchedCandlesRef.current || [];
      if (!cs.length) {
        setEmaOn(true);
        return;
      }

      const closes = cs.map((c) => c.close);
      const values = calculateEMA(closes, 20);
      const line = chart.addSeries(LineSeries, {
        color: "#FF6B6B",
        lineWidth: 2,
      });
      const lineData = cs.map((c, i) => ({
        time: c.time as UTCTimestamp,
        value: values[i],
      }));
      line.setData(lineData);
      emaRef.current = line;
      setEmaOn(true);
    } else {
      if (emaRef.current) {
        chart.removeSeries(emaRef.current);
        emaRef.current = null;
      }
      setEmaOn(false);
    }
  }

  function pxToTime(x: number): number | null {
    const chart = chartRef.current;
    if (!chart) return null;
    const t = chart.timeScale().coordinateToTime(x);
    if (typeof t === "number") return t;
    if (t && typeof t === "object" && "year" in t) {
      const bd = t as BusinessDay;
      return Math.floor(Date.UTC(bd.year, bd.month - 1, bd.day) / 1000);
    }
    return null;
  }

  function pxToPrice(y: number) {
    const series = areaRef.current;
    if (!series) return null;
    return series.coordinateToPrice?.(y) ?? null;
  }

  function timeToX(ts: number) {
    const chart = chartRef.current;
    if (!chart) return null;
    const coord = chart.timeScale().timeToCoordinate(ts as UTCTimestamp);
    return coord == null ? null : coord;
  }

  function priceToY(price: number) {
    const series = areaRef.current;
    if (!series) return null;
    const coord = series.priceToCoordinate?.(price);
    return coord == null ? null : coord;
  }

  function resizeOverlay() {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const rect = wrap.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = rect.width + "px";
    canvas.style.height = rect.height + "px";
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
  }

  const drawOverlayRef = useRef<number | null>(null);
  const drawOverlay = useCallback(() => {
    if (drawOverlayRef.current !== null) {
      cancelAnimationFrame(drawOverlayRef.current);
    }

    drawOverlayRef.current = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(dpr, dpr);

      drawings.forEach((drawing) => {
        if (drawing.type === "trendline" && drawing.points.length === 2) {
          const [start, end] = drawing.points;
          const x1 = timeToX(start.time);
          const y1 = priceToY(start.price);
          const x2 = timeToX(end.time);
          const y2 = priceToY(end.price);

          if (x1 !== null && y1 !== null && x2 !== null && y2 !== null) {
            ctx.strokeStyle = drawing.color || "#FF6B6B";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        } else if (drawing.type === "horizontal" && drawing.points.length === 1) {
          const point = drawing.points[0];
          const y = priceToY(point.price);
          if (y !== null) {
            ctx.strokeStyle = drawing.color || "#4ECDC4";
            ctx.lineWidth = 1;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width / dpr, y);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      });

      if (isDrawing && currentDrawing) {
        if (
          currentDrawing.type === "trendline" &&
          currentDrawing.points.length === 1
        ) {
          const startPoint = currentDrawing.points[0];
          const x1 = timeToX(startPoint.time);
          const y1 = priceToY(startPoint.price);

          if (x1 !== null && y1 !== null) {
            ctx.strokeStyle = currentDrawing.color || "#FF6B6B";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(currentDrawing.currentX, currentDrawing.currentY);
            ctx.stroke();
          }
        }
      }

      ctx.restore();
      drawOverlayRef.current = null;
    });
  }, [drawings, isDrawing, currentDrawing, timeToX, priceToY]);

  const handleCanvasClick = useCallback((e: React.MouseEvent) => {
    if (tool === Tool.None || tool === Tool.Crosshair) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const time = pxToTime(x);
    const price = pxToPrice(y);

    if (time === null || price === null) return;

    if (tool === Tool.Trendline) {
      if (!isDrawing) {
        setIsDrawing(true);
        setCurrentDrawing({
          type: "trendline",
          points: [{ time, price }],
          color: "#FF6B6B",
          currentX: x,
          currentY: y,
        });
      } else {
        setIsDrawing(false);
        setDrawings((prev) => [
          ...prev,
          {
            type: "trendline",
            points: [...currentDrawing.points, { time, price }],
            color: currentDrawing.color,
          },
        ]);
        setCurrentDrawing(null);
      }
    } else if (tool === Tool.Horizontal) {
      setDrawings((prev) => [
        ...prev,
        {
          type: "horizontal",
          points: [{ time, price }],
          color: "#4ECDC4",
        },
      ]);
    }

    drawOverlay();
  }, [tool, isDrawing, currentDrawing, drawOverlay]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (isDrawing && currentDrawing) {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      setCurrentDrawing((prev: any) =>
        prev ? { ...prev, currentX: x, currentY: y } : null
      );
      drawOverlay();
      return;
    }

    if ((tool === Tool.None || tool === Tool.Crosshair) && isDraggingRef.current) {
      const chart = chartRef.current;
      if (!chart) return;

      const rect = wrapRef.current?.getBoundingClientRect();
      if (!rect) return;

      const deltaX = e.clientX - lastMouseXRef.current;
      const timeScale = chart.timeScale();
      const range = timeScale.getVisibleLogicalRange();

      if (range) {

        const barSpacing = timeScale.options().barSpacing || 3;
        const scrollDistance = deltaX / barSpacing;

        const totalCandles = lastFetchedCandlesRef.current?.length || 0;
        const currentRangeSize = range.to - range.from;

        const desiredFrom = range.from - scrollDistance;
        const desiredTo = range.to - scrollDistance;

        let newFrom: number;
        let newTo: number;

        if (desiredFrom < 0) {

          newFrom = 0;
          newTo = Math.min(totalCandles, currentRangeSize);
        } else if (desiredTo > totalCandles) {

          newTo = totalCandles;
          newFrom = Math.max(0, totalCandles - currentRangeSize);
        } else {

          newFrom = desiredFrom;
          newTo = desiredFrom + currentRangeSize;
        }

        if (newFrom >= 0 && newTo <= totalCandles && newTo > newFrom) {
          timeScale.setVisibleLogicalRange({
            from: newFrom,
            to: newTo,
          });
        }
      }

      lastMouseXRef.current = e.clientX;
    } else if (tool === Tool.None || tool === Tool.Crosshair) {

      if (!isDraggingRef.current) {
        canvas.style.cursor = 'grab';
      }
    }
  }, [tool, isDrawing, currentDrawing, isDraggingRef, drawOverlay]);

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {

    if (tool === Tool.None || tool === Tool.Crosshair) {
      if (e.button === 0) {
        isDraggingRef.current = true;
        lastMouseXRef.current = e.clientX;
        setShowZoomHint(false);

        const canvas = canvasRef.current;
        if (canvas) {
          canvas.style.cursor = 'grabbing';
        }
      }
    }
  }, [tool]);

  const handleCanvasMouseUp = useCallback(() => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;

      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.cursor = tool === Tool.None || tool === Tool.Crosshair ? 'grab' : 'crosshair';
      }
    }
  }, [tool]);

  const handleCanvasMouseLeave = useCallback(() => {
    setCrosshairData({ price: null, time: null, x: null, y: null });

    if (isDraggingRef.current) {
      isDraggingRef.current = false;

      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.cursor = tool === Tool.Crosshair ? 'crosshair' : (tool === Tool.None ? 'grab' : 'crosshair');
      }
    }
  }, [tool]);

  const clearDrawings = useCallback(() => {
    setDrawings([]);
    setCurrentDrawing(null);
    setIsDrawing(false);
    drawOverlay();
  }, [drawOverlay]);

  useEffect(() => {
    drawOverlay();
  }, [drawings, isDrawing, currentDrawing, drawOverlay]);

  useEffect(() => {
    resizeOverlay();
    drawOverlay();
  }, []);

  const mouseMoveThrottleRef = useRef<number | null>(null);
  const lastMouseMoveTimeRef = useRef<number>(0);
  const MOUSE_MOVE_THROTTLE_MS = 16;

  const handleContainerWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const chart = chartRef.current;
    if (!chart) return;

    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;

    const wheelEvent = e.nativeEvent as WheelEvent;
    const isShift = e.shiftKey;
    const isCtrlOrCmd = e.ctrlKey || e.metaKey;

    const timeScale = chart.timeScale();
    const range = timeScale.getVisibleLogicalRange();
    if (!range) return;

    const totalCandles = lastFetchedCandlesRef.current?.length || 0;

    if (isShift || isCtrlOrCmd) {
      const mouseX = wheelEvent.clientX - rect.left;
      const zoomFactor = wheelEvent.deltaY > 0 ? 1.2 : 0.8;

      try {
        const mouseLogicalIndex = timeScale.coordinateToLogical(mouseX);

        if (mouseLogicalIndex !== null && mouseLogicalIndex !== undefined) {
          const currentRange = range.to - range.from;
          const newRange = currentRange * zoomFactor;
          const mousePosInRange = (mouseLogicalIndex - range.from) / currentRange;

          const newFrom = mouseLogicalIndex - (newRange * mousePosInRange);
          const newTo = mouseLogicalIndex + (newRange * (1 - mousePosInRange));

          timeScale.setVisibleLogicalRange({
            from: Math.max(0, Math.min(newFrom, totalCandles - 1)),
            to: Math.min(totalCandles, Math.max(newTo, newFrom + 1)),
          });
        } else {
          const center = (range.from + range.to) / 2;
          const newLength = (range.to - range.from) * zoomFactor;

          timeScale.setVisibleLogicalRange({
            from: Math.max(0, center - newLength / 2),
            to: Math.min(totalCandles, center + newLength / 2),
          });
        }
      } catch (error) {
        const center = (range.from + range.to) / 2;
        const newLength = (range.to - range.from) * zoomFactor;

        timeScale.setVisibleLogicalRange({
          from: Math.max(0, center - newLength / 2),
          to: Math.min(totalCandles, center + newLength / 2),
        });
      }
    } else {

      const scrollSpeed = 5;
      const scrollDirection = wheelEvent.deltaY > 0 ? 1 : -1;
      const scrollAmount = scrollSpeed * scrollDirection;

      const newFrom = Math.max(0, Math.min(range.from + scrollAmount, totalCandles - 1));
      const newTo = Math.min(totalCandles, Math.max(range.to + scrollAmount, newFrom + 1));

      timeScale.setVisibleLogicalRange({
        from: newFrom,
        to: newTo,
      });
    }
  }, []);

  const handleCanvasMouseMoveOptimized = useCallback((e: React.MouseEvent) => {
    const now = performance.now();
    if (now - lastMouseMoveTimeRef.current < MOUSE_MOVE_THROTTLE_MS) {
      return;
    }
    lastMouseMoveTimeRef.current = now;

    if (mouseMoveThrottleRef.current !== null) {
      cancelAnimationFrame(mouseMoveThrottleRef.current);
    }

    const currentTool = tool;
    const currentIsDrawing = isDrawing;
    const currentDrawingState = currentDrawing;
    const currentDrawOverlay = drawOverlay;

    mouseMoveThrottleRef.current = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const chart = chartRef.current;
      const wrap = wrapRef.current;
      if (!chart || !wrap || !areaRef.current) return;

      const rect = wrap.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      if (currentIsDrawing && currentDrawingState) {
        setCurrentDrawing((prev: any) =>
          prev ? { ...prev, currentX: mouseX, currentY: mouseY } : null
        );
        currentDrawOverlay();
        return;
      }

      if ((currentTool === Tool.None || currentTool === Tool.Crosshair) && isDraggingRef.current) {
        const deltaX = e.clientX - lastMouseXRef.current;
        const timeScale = chart.timeScale();
        const range = timeScale.getVisibleLogicalRange();

        if (range) {
          const barSpacing = timeScale.options().barSpacing || 3;
          const scrollDistance = deltaX / barSpacing;

          const totalCandles = lastFetchedCandlesRef.current?.length || 0;
          const currentRangeSize = range.to - range.from;

          const desiredFrom = range.from - scrollDistance;
          const desiredTo = range.to - scrollDistance;

          let newFrom: number;
          let newTo: number;

          if (desiredFrom < 0) {
            newFrom = 0;
            newTo = Math.min(totalCandles, currentRangeSize);
          } else if (desiredTo > totalCandles) {
            newTo = totalCandles;
            newFrom = Math.max(0, totalCandles - currentRangeSize);
          } else {
            newFrom = desiredFrom;
            newTo = desiredFrom + currentRangeSize;
          }

          if (newFrom >= 0 && newTo <= totalCandles && newTo > newFrom) {
            timeScale.setVisibleLogicalRange({
              from: newFrom,
              to: newTo,
            });
          }
        }

        lastMouseXRef.current = e.clientX;

        if (mouseX >= 0 && mouseX <= rect.width && mouseY >= 0 && mouseY <= rect.height) {
          let price: number | null = null;
          let timestamp: number | null = null;

          try {
            const priceScale = chart.priceScale('right');
            if (priceScale) {
              const visibleRange = priceScale.getVisibleRange();
              if (visibleRange) {
                const chartHeight = rect.height;
                const normalizedY = (chartHeight - mouseY) / chartHeight;
                const priceRange = visibleRange.to - visibleRange.from;
                price = visibleRange.from + (priceRange * normalizedY);
              }
            }
          } catch (e) {
          }

          try {
            const timeScale = chart.timeScale();
            const logicalIndex = timeScale.coordinateToLogical(mouseX);
            if (logicalIndex !== null && areaRef.current) {
              const seriesData = areaRef.current.data();
              if (seriesData && seriesData.length > 0) {
                const index = Math.max(0, Math.min(seriesData.length - 1, Math.floor(logicalIndex)));
                const point = seriesData[index];
                if (point) {
                  if (typeof point.time === 'number') {
                    timestamp = point.time;
                  } else if (point.time && typeof point.time === 'object' && 'year' in point.time) {
                    const bd = point.time as BusinessDay;
                    timestamp = Math.floor(Date.UTC(bd.year, bd.month - 1, bd.day, 0, 0, 0) / 1000);
                  }
                }
              }
            }
            if (timestamp === null) {
              timestamp = Math.floor(Date.now() / 1000);
            }
          } catch (e) {
            timestamp = Math.floor(Date.now() / 1000);
          }

          if (price !== null && timestamp !== null) {
            const time = new Date(timestamp * 1000);
            let year = time.getUTCFullYear();
            let month = time.getUTCMonth();
            let day = time.getUTCDate();
            let hours = time.getUTCHours();
            let minutes = time.getUTCMinutes();
            let seconds = time.getUTCSeconds();

            const nowGMT = new Date(Date.now());
            const nowYear = nowGMT.getUTCFullYear();
            const nowMonth = nowGMT.getUTCMonth();
            const nowDay = nowGMT.getUTCDate();

            const timestampDateNum = Date.UTC(year, month, day);
            const currentDateNum = Date.UTC(nowYear, nowMonth, nowDay);

            if (timestampDateNum > currentDateNum) {
              year = nowYear;
              month = nowMonth;
              day = nowDay;
              hours = nowGMT.getUTCHours();
              minutes = nowGMT.getUTCMinutes();
              seconds = nowGMT.getUTCSeconds();
            }

            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const dateStr = `${monthNames[month]} ${day}, ${year}`;
            const timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
            const timeString = `${dateStr} ${timeStr} GMT`;

            setCrosshairData({
              price,
              time: timeString,
              x: mouseX,
              y: mouseY
            });
          }
        }
      } else {
        if (currentTool === Tool.Crosshair) {
          canvas.style.cursor = 'crosshair';
        } else if (currentTool === Tool.None) {
          canvas.style.cursor = isDraggingRef.current ? 'grabbing' : 'grab';
        } else {
          canvas.style.cursor = 'crosshair';
        }

        if (mouseX >= 0 && mouseX <= rect.width && mouseY >= 0 && mouseY <= rect.height) {
          let price: number | null = null;
          let timestamp: number | null = null;

          try {
            const priceScale = chart.priceScale('right');
            if (priceScale) {
              const visibleRange = priceScale.getVisibleRange();
              if (visibleRange) {
                const chartHeight = rect.height;
                const normalizedY = (chartHeight - mouseY) / chartHeight;
                const priceRange = visibleRange.to - visibleRange.from;
                price = visibleRange.from + (priceRange * normalizedY);
              }
            }
          } catch (e) {
          }

          try {
            const timeScale = chart.timeScale();
            const logicalIndex = timeScale.coordinateToLogical(mouseX);
            if (logicalIndex !== null && areaRef.current) {
              const seriesData = areaRef.current.data();
              if (seriesData && seriesData.length > 0) {
                const index = Math.max(0, Math.min(seriesData.length - 1, Math.floor(logicalIndex)));
                const point = seriesData[index];
                if (point) {
                  if (typeof point.time === 'number') {
                    timestamp = point.time;
                  } else if (point.time && typeof point.time === 'object' && 'year' in point.time) {
                    const bd = point.time as BusinessDay;
                    timestamp = Math.floor(Date.UTC(bd.year, bd.month - 1, bd.day, 0, 0, 0) / 1000);
                  }
                }
              }
            }
            if (timestamp === null) {
              timestamp = Math.floor(Date.now() / 1000);
            }
          } catch (e) {
            timestamp = Math.floor(Date.now() / 1000);
          }

          if (price !== null && timestamp !== null) {
            const time = new Date(timestamp);
            const year = time.getUTCFullYear();
            const month = time.getUTCMonth();
            const day = time.getUTCDate();
            const hours = time.getUTCHours();
            const minutes = time.getUTCMinutes();
            const seconds = time.getUTCSeconds();
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const dateStr = `${monthNames[month]} ${day}, ${year}`;
            const timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
            const timeString = `${dateStr} ${timeStr} GMT`;

            setCrosshairData({
              price,
              time: timeString,
              x: mouseX,
              y: mouseY
            });
          }
        }
      }
    });
  }, [tool, isDrawing, currentDrawing, drawOverlay]);

  const handleTogglePercentageView = useCallback(() => setIsPercentageView(prev => !prev), []);
  const handleToggleLogScale = useCallback(() => setIsLogScale(prev => !prev), []);
  const handleToggleAutoScale = useCallback(() => setIsAutoScale(prev => !prev), []);

  const [gmtTime, setGmtTime] = useState("");
  const [gmtDate, setGmtDate] = useState("");
  const [showCrosshairTime, setShowCrosshairTime] = useState(false);

  return (
    <>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
      <div
        className="flex flex-col h-full w-full overflow-hidden dark:bg-[#0B1220] bg-white"
        onWheel={handleContainerWheel}
        data-chart-container
      >
        { }
        <div className="flex flex-1 min-h-0">
          { }
          <LeftToolbar
            selectedInterval={selectedInterval}
            onIntervalChange={setSelectedInterval}
            chartType={chartType}
            onChartTypeChange={setChartType}
            tool={tool}
            onToolChange={setTool}
            emaOn={emaOn}
            onEmaToggle={() => applyEMA()}
            onClearDrawings={clearDrawings}
            isMobile={isMobile}
          />

          { }
          <ChartContainer
            wrapRef={wrapRef}
            canvasRef={canvasRef}
            chartRef={chartRef}
            lastFetchedCandlesRef={lastFetchedCandlesRef}
            tool={tool}
            chartReady={chartReady}
            isMarketDataLoading={isMarketDataLoading}
            loadingMore={loadingMoreRef.current}
            marketData={marketData}
            symbol={mappedSymbol}
            currentPrice={currentPrice}
            priceChange={priceChange}
            priceChangePercent={priceChangePercent}
            crosshairData={crosshairData}
            showZoomHint={showZoomHint}
            themeStyles={themeStyles}
            isMobile={isMobile}
            onCanvasClick={handleCanvasClick}
            onCanvasMouseDown={handleCanvasMouseDown}
            onCanvasMouseMove={handleCanvasMouseMoveOptimized}
            onCanvasMouseUp={handleCanvasMouseUp}
            onCanvasMouseLeave={handleCanvasMouseLeave}
          />
        </div>

        { }
        <BottomToolbar
          selectedTimeframe={selectedTimeframe}
          onTimeframeChange={setSelectedTimeframe}
          chartRef={chartRef}
          lastFetchedCandlesRef={lastFetchedCandlesRef}
          isPercentageView={isPercentageView}
          isLogScale={isLogScale}
          isAutoScale={isAutoScale}
          onTogglePercentageView={handleTogglePercentageView}
          onToggleLogScale={handleToggleLogScale}
          onToggleAutoScale={handleToggleAutoScale}
          themeStyles={themeStyles}
          isMobile={isMobile}
          gmtTime={gmtTime}
          gmtDate={gmtDate}
        />
      </div>
    </>
  );
};

export default TradingViewWidget;
