/**
 * Chart Navigation Component
 * Navigation buttons for zooming and scrolling
 */

import type React from "react";
import type { RefObject } from "react";
import type { IChartApi } from "lightweight-charts";
import type { Candle } from "../../../../services/api";
import type { ThemeStyles } from "../hooks/useChartTheme";

interface ChartNavigationProps {
  chartRef: RefObject<IChartApi | null>;
  lastFetchedCandlesRef: RefObject<Candle[] | null>;
  themeStyles: ThemeStyles;
  isMobile: boolean;
}

export const ChartNavigation: React.FC<ChartNavigationProps> = ({
  chartRef,
  lastFetchedCandlesRef,
  themeStyles,
  isMobile,
}) => {
  const { navBg, navBorder, navText, navHover } = themeStyles;

  const handleZoomOut = () => {
    const chart = chartRef.current;
    if (!chart) return;
    const timeScale = chart.timeScale();
    const range = timeScale.getVisibleLogicalRange();
    if (!range) return;

    const zoomFactor = 1.2;
    const center = (range.from + range.to) / 2;
    const newLength = (range.to - range.from) * zoomFactor;
    const totalCandles = lastFetchedCandlesRef.current?.length || 0;

    timeScale.setVisibleLogicalRange({
      from: Math.max(0, center - newLength / 2),
      to: Math.min(totalCandles || range.to, center + newLength / 2),
    });
  };

  const handleZoomIn = () => {
    const chart = chartRef.current;
    if (!chart) return;
    const timeScale = chart.timeScale();
    const range = timeScale.getVisibleLogicalRange();
    if (!range) return;

    const zoomFactor = 0.8;
    const center = (range.from + range.to) / 2;
    const newLength = (range.to - range.from) * zoomFactor;
    const totalCandles = lastFetchedCandlesRef.current?.length || 0;

    timeScale.setVisibleLogicalRange({
      from: Math.max(0, center - newLength / 2),
      to: Math.min(totalCandles || range.to, center + newLength / 2),
    });
  };

  const handleScrollLeft = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const chart = chartRef.current;
    if (!chart) return;
    const timeScale = chart.timeScale();
    const range = timeScale.getVisibleLogicalRange();
    if (!range) return;

    const currentRangeSize = range.to - range.from;
    const scrollAmount = currentRangeSize * 0.5;
    const totalCandles = lastFetchedCandlesRef.current?.length || 0;

    const newFrom = Math.max(0, range.from - scrollAmount);
    const newTo = newFrom + currentRangeSize;

    if (newFrom >= 0 && newTo <= totalCandles) {
      timeScale.setVisibleLogicalRange({
        from: newFrom,
        to: newTo,
      });
    } else if (newFrom >= 0) {
      const adjustedTo = Math.min(totalCandles, newTo);
      const adjustedFrom = Math.max(0, adjustedTo - currentRangeSize);
      timeScale.setVisibleLogicalRange({
        from: adjustedFrom,
        to: adjustedTo,
      });
    }
  };

  const handleScrollRight = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const chart = chartRef.current;
    if (!chart) return;
    const timeScale = chart.timeScale();
    const range = timeScale.getVisibleLogicalRange();
    if (!range) return;

    const currentRangeSize = range.to - range.from;
    const scrollAmount = currentRangeSize * 0.5;
    const totalCandles = lastFetchedCandlesRef.current?.length || 0;

    const newTo = Math.min(totalCandles, range.to + scrollAmount);
    const newFrom = newTo - currentRangeSize;

    if (newFrom >= 0 && newTo <= totalCandles) {
      timeScale.setVisibleLogicalRange({
        from: newFrom,
        to: newTo,
      });
    } else if (newTo <= totalCandles) {
      const adjustedFrom = Math.max(0, newFrom);
      const adjustedTo = Math.min(totalCandles, adjustedFrom + currentRangeSize);
      timeScale.setVisibleLogicalRange({
        from: adjustedFrom,
        to: adjustedTo,
      });
    }
  };

  const handleReset = () => {
    const chart = chartRef.current;
    if (!chart) return;

    const timeScale = chart.timeScale();
    timeScale.fitContent();

    const priceScale = chart.priceScale('right');
    priceScale.applyOptions({ autoScale: true });
  };

  const buttonStyle = {
    border: `1px solid ${navBorder}`,
    background: navBg,
    color: navText,
  };

  const buttonProps = (onClick: (e: React.MouseEvent) => void) => ({
    onClick,
    className: `${isMobile ? "w-7 h-7 text-sm" : "w-8 h-8 text-base"} rounded-full flex items-center justify-center transition-all duration-200 touch-manipulation cursor-pointer`,
    style: buttonStyle,
    onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!isMobile) e.currentTarget.style.background = navHover;
    },
    onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!isMobile) e.currentTarget.style.background = navBg;
    },
    onTouchStart: (e: React.TouchEvent<HTMLButtonElement>) => {
      e.currentTarget.style.background = navHover;
    },
    onTouchEnd: (e: React.TouchEvent<HTMLButtonElement>) => {
      e.currentTarget.style.background = navBg;
    },
  });

  return (
    <div
      className={`absolute ${isMobile ? "top-20" : "top-5"} left-1/2 -translate-x-1/2 flex items-center ${isMobile ? "gap-1" : "gap-2"} z-[150] ${isMobile ? "p-1.5 px-2" : "p-2 px-3"} rounded-lg border shadow-[0_4px_12px_rgba(0,0,0,0.3)] ${isMobile ? "max-w-[95%]" : ""}`}
      style={{
        backgroundColor: navBg,
        borderColor: navBorder,
      }}
    >
      <button
        {...buttonProps(() => handleZoomOut())}
        title="Zoom Out (Shift + Wheel)"
      >
        −
      </button>

      <button
        {...buttonProps(() => handleZoomIn())}
        title="Zoom In (Shift + Wheel)"
      >
        +
      </button>

      <button
        {...buttonProps(handleScrollLeft)}
        title="Scroll to the Left (Wheel Up)"
      >
        ‹
      </button>

      <button
        {...buttonProps(handleScrollRight)}
        title="Scroll to the Right (Wheel Down)"
      >
        ›
      </button>

      <button
        {...buttonProps(handleReset)}
        title="Reset Chart (Alt + R or Double-click)"
      >
        ↻
      </button>
    </div>
  );
};

