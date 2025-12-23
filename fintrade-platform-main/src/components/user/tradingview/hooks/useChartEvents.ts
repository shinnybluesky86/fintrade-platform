/**
 * Hook for managing chart event handlers (wheel, mouse, etc.)
 */

import { useEffect, useRef, type RefObject, useCallback } from "react";
import type { IChartApi, ISeriesApi } from "lightweight-charts";
import { Tool } from "../types";
import type { Candle } from "../../../../services/api";

interface UseChartEventsProps {
  canvasRef: RefObject<HTMLCanvasElement>;
  wrapRef: RefObject<HTMLDivElement>;
  chartRef: RefObject<IChartApi | null>;
  seriesRef: RefObject<ISeriesApi<"Candlestick"> | ISeriesApi<"Line"> | ISeriesApi<"Area"> | null>;
  lastFetchedCandlesRef: RefObject<Candle[] | null>;
  tool: Tool;
  chartReady: boolean;
  onShowZoomHint: (show: boolean) => void;
  onDrawingClick?: (e: React.MouseEvent) => void;
  onDrawingMouseMove?: (e: React.MouseEvent) => void;
  onDrawingMouseDown?: (e: React.MouseEvent) => void;
  onDrawingMouseUp?: () => void;
  onDrawingMouseLeave?: () => void;
}

export function useChartEvents({
  canvasRef,
  wrapRef,
  chartRef,
  seriesRef,
  lastFetchedCandlesRef,
  tool,
  chartReady,
  onShowZoomHint,
  onDrawingClick,
  onDrawingMouseMove,
  onDrawingMouseDown,
  onDrawingMouseUp,
  onDrawingMouseLeave,
}: UseChartEventsProps) {
  const isDraggingRef = useRef<boolean>(false);
  const lastMouseXRef = useRef<number>(0);

  // Wheel event handler for zooming and scrolling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      onShowZoomHint(false);

      const chart = chartRef.current;
      if (!chart) return;

      const rect = wrapRef.current?.getBoundingClientRect();
      if (!rect) return;

      const mouseX = e.clientX - rect.left;
      const isAlt = e.altKey;

      if (!isAlt) {
        // ZOOM MODE (default behavior)
        if (mouseX > rect.width - 60) {
          // Zoom price scale (Y-axis)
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
          // Zoom time scale (X-axis)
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
        // SCROLL MODE (Alt + wheel)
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
  }, [canvasRef, chartRef, wrapRef, lastFetchedCandlesRef, chartReady, tool, onShowZoomHint]);

  // Mouse event handlers for dragging/panning
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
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
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.style.cursor = 'grab';
        }
      }
    }

    onDrawingMouseMove?.(e);
  }, [tool, canvasRef, chartRef, wrapRef, lastFetchedCandlesRef, onDrawingMouseMove]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (tool === Tool.None || tool === Tool.Crosshair) {
      if (e.button === 0) {
        isDraggingRef.current = true;
        lastMouseXRef.current = e.clientX;
        onShowZoomHint(false);
        
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.style.cursor = 'grabbing';
        }
      }
    }
    onDrawingMouseDown?.(e);
  }, [tool, canvasRef, onShowZoomHint, onDrawingMouseDown]);

  const handleMouseUp = useCallback(() => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.cursor = tool === Tool.None || tool === Tool.Crosshair ? 'grab' : 'crosshair';
      }
    }
    onDrawingMouseUp?.();
  }, [tool, canvasRef, onDrawingMouseUp]);

  const handleMouseLeave = useCallback(() => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.cursor = tool === Tool.None || tool === Tool.Crosshair ? 'grab' : 'crosshair';
      }
    }
    onDrawingMouseLeave?.();
  }, [tool, canvasRef, onDrawingMouseLeave]);

  // Global mouseup handler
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
  }, [tool, canvasRef]);

  return {
    handleMouseMove,
    handleMouseDown,
    handleMouseUp,
    handleMouseLeave,
    handleClick: onDrawingClick,
  };
}

