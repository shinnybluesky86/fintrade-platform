/**
 * Bottom Toolbar Component
 * Contains timeframes, date picker, and settings
 */

import type React from "react";
import type { RefObject } from "react";
import type { IChartApi } from "lightweight-charts";
import type { BusinessDay } from "lightweight-charts";
import type { Timeframe, IntervalKey } from "../types";
import type { Candle } from "@/services/api";
import type { ThemeStyles } from "../hooks/useChartTheme";

interface BottomToolbarProps {
  selectedTimeframe: Timeframe;
  onTimeframeChange: (timeframe: Timeframe) => void;
  chartRef: RefObject<IChartApi | null>;
  lastFetchedCandlesRef: RefObject<Candle[] | null>;
  isPercentageView: boolean;
  isLogScale: boolean;
  isAutoScale: boolean;
  onTogglePercentageView: () => void;
  onToggleLogScale: () => void;
  onToggleAutoScale: () => void;
  themeStyles: ThemeStyles;
  isMobile: boolean;
  gmtTime?: string;
  gmtDate?: string;
}

export const BottomToolbar: React.FC<BottomToolbarProps> = ({
  selectedTimeframe,
  onTimeframeChange,
  chartRef,
  lastFetchedCandlesRef,
  isPercentageView,
  isLogScale,
  isAutoScale,
  onTogglePercentageView,
  onToggleLogScale,
  onToggleAutoScale,
  themeStyles,
  isMobile,
  gmtTime,
  gmtDate,
}) => {
  const { navBg, navBorder, navText, btnActive, btnActiveText } = themeStyles;

  const handleDatePicker = () => {
    const input = document.createElement("input");
    input.type = "date";

    const minDate = new Date();
    minDate.setFullYear(minDate.getFullYear() - 5);
    input.min = minDate.toISOString().split("T")[0];

    const maxDate = new Date();
    input.max = maxDate.toISOString().split("T")[0];
    input.value = maxDate.toISOString().split("T")[0];

    input.style.position = "fixed";
    input.style.opacity = "0";
    input.style.pointerEvents = "none";

    document.body.appendChild(input);
    input.click();

    input.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      if (target.value) {
        const selectedDate = new Date(target.value + "T00:00:00");
        const now = new Date();
        const daysDiff = Math.ceil(
          (now.getTime() - selectedDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        let timeframe: Timeframe;
        if (daysDiff <= 1) {
          timeframe = "1D";
        } else if (daysDiff <= 5) {
          timeframe = "5D";
        } else if (daysDiff <= 30) {
          timeframe = "1M";
        } else if (daysDiff <= 90) {
          timeframe = "3M";
        } else if (daysDiff <= 180) {
          timeframe = "6M";
        } else if (daysDiff <= 365) {
          timeframe = "1Y";
        } else {
          timeframe = "5Y";
        }

        onTimeframeChange(timeframe);

        setTimeout(() => {
          const chart = chartRef.current;
          if (!chart) return;

          const timeScale = chart.timeScale();
          const candles = lastFetchedCandlesRef.current || [];
          if (candles.length === 0) return;

          const selectedTimestamp = selectedDate.getTime() / 1000;
          let closestIndex = 0;
          let minDiff = Number.POSITIVE_INFINITY;

          candles.forEach((candle, index) => {
            const candleTime =
              typeof candle.time === "number"
                ? candle.time
                : candle.time &&
                  typeof candle.time === "object" &&
                  "year" in candle.time
                ? Math.floor(
                    Date.UTC(
                      (candle.time as BusinessDay).year,
                      (candle.time as BusinessDay).month - 1,
                      (candle.time as BusinessDay).day
                    ) / 1000
                  )
                : 0;

            const diff = Math.abs(candleTime - selectedTimestamp);
            if (diff < minDiff) {
              minDiff = diff;
              closestIndex = index;
            }
          });

          timeScale.setVisibleLogicalRange({
            from: closestIndex,
            to: candles.length,
          });
        }, 500);
      }

      document.body.removeChild(input);
    };

    setTimeout(() => {
      if (document.body.contains(input)) {
        document.body.removeChild(input);
      }
    }, 100);
  };

  return (
    <div
      className={`flex items-center ${
        isMobile ? "justify-center" : "justify-end"
      } ${isMobile ? "p-2 px-1" : "p-2 px-3 pl-[60px]"} ${
        isMobile ? "gap-1" : "gap-2"
      } flex-wrap ${
        isMobile ? "overflow-x-auto" : "overflow-x-visible"
      } touch-pan-x`}
      style={{
        borderTop: `1px solid ${navBorder}`,
        backgroundColor: navBg,
      }}
    >
      <div
        className={`flex items-center ${
          isMobile ? "gap-0.5" : "gap-1"
        } ${isMobile ? "ml-0" : "ml-auto"} flex-nowrap`}
      >
        {/* Timeframes */}
        {(["1D", "5D", "1M", "3M", "6M", "1Y", "5Y"] as Timeframe[]).map(
          (timeframe) => {
            const isActive = selectedTimeframe === timeframe;
            return (
              <button
                key={timeframe}
                onClick={() => onTimeframeChange(timeframe)}
                className={`${
                  isMobile ? "px-2 py-1 text-[11px]" : "px-3 py-1.5 text-[13px]"
                } rounded border cursor-pointer transition-all duration-200 whitespace-nowrap touch-manipulation ${
                  isActive ? "font-semibold" : "font-medium"
                }`}
                style={{
                  borderColor: navBorder,
                  background: isActive ? btnActive : "transparent",
                  color: isActive ? btnActiveText : navText,
                }}
              >
                {timeframe}
              </button>
            );
          }
        )}

        {/* Calendar Date Picker */}
        <button
          onClick={handleDatePicker}
          className={`${
            isMobile ? "px-2 py-1 text-[11px]" : "px-3 py-1.5 text-[13px]"
          } rounded border cursor-pointer touch-manipulation bg-transparent`}
          style={{
            borderColor: navBorder,
            color: navText,
          }}
          title="Select Date (5 years ago - now)"
        >
          📅
        </button>
      </div>

      {/* Footer Controls */}
      <div
        className={`flex items-center ${
          isMobile ? "gap-1" : "gap-2"
        } flex-wrap ${isMobile ? "ml-auto" : "ml-0"}`}
      >
        {/* LIVE GMT Time */}
        {!isMobile && gmtTime && (
          <div
            className="text-xs font-mono flex flex-col items-end leading-[1.3]"
            style={{ color: navText }}
          >
            <div className="font-semibold text-[13px]">{gmtTime} GMT</div>
            <div className="text-[10px] opacity-80 mt-[1px]">{gmtDate}</div>
          </div>
        )}

        {/* Settings Toggles */}
        <button
          onClick={onTogglePercentageView}
          className={`${
            isMobile ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-xs"
          } rounded border cursor-pointer touch-manipulation bg-transparent`}
          style={{
            borderColor: navBorder,
            background: isPercentageView ? btnActive : "transparent",
            color: isPercentageView ? btnActiveText : navText,
          }}
          title="Percentage View"
        >
          %
        </button>

        <button
          onClick={onToggleLogScale}
          className={`${
            isMobile ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-xs"
          } rounded border cursor-pointer touch-manipulation bg-transparent`}
          style={{
            borderColor: navBorder,
            background: isLogScale ? btnActive : "transparent",
            color: isLogScale ? btnActiveText : navText,
          }}
          title="Logarithmic Scale"
        >
          log
        </button>

        <button
          onClick={onToggleAutoScale}
          className={`${
            isMobile ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-xs"
          } rounded border cursor-pointer touch-manipulation bg-transparent`}
          style={{
            borderColor: navBorder,
            background: isAutoScale ? btnActive : "transparent",
            color: isAutoScale ? btnActiveText : navText,
          }}
          title="Auto Scale"
        >
          auto
        </button>
      </div>
    </div>
  );
};

