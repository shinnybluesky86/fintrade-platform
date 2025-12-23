/**
 * Chart Toolbar Component
 * Navigation controls, timeframes, and chart settings
 */

import type React from "react";
import type { Timeframe } from "../types";

interface ChartToolbarProps {
  selectedTimeframe: Timeframe;
  onTimeframeChange: (timeframe: Timeframe) => void;
  isPercentageView: boolean;
  onPercentageViewToggle: () => void;
  isLogScale: boolean;
  onLogScaleToggle: () => void;
  isAutoScale: boolean;
  onAutoScaleToggle: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onScrollLeft: () => void;
  onScrollRight: () => void;
  onReset: () => void;
  gmtTime?: string;
  gmtDate?: string;
  isDark: boolean;
  isMobile: boolean;
  showZoomHint: boolean;
}

export const ChartToolbar: React.FC<ChartToolbarProps> = ({
  selectedTimeframe,
  onTimeframeChange,
  isPercentageView,
  onPercentageViewToggle,
  isLogScale,
  onLogScaleToggle,
  isAutoScale,
  onAutoScaleToggle,
  onZoomIn,
  onZoomOut,
  onScrollLeft,
  onScrollRight,
  onReset,
  gmtTime,
  gmtDate,
  isDark,
  isMobile,
  showZoomHint,
}) => {
  const navBg = isDark ? "#0E1626" : "#F8F9FA";
  const navBorder = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)";
  const navText = isDark ? "#E5E7EB" : "#111827";
  const navHover = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)";
  const btnActive = "#00D4FF";
  const btnActiveText = "#000000";

  const timeframes: Timeframe[] = ["1D", "5D", "1M", "3M", "6M", "1Y", "5Y"];

  return (
    <>
      {/* Top Toolbar - Navigation Controls */}
      <div
        className={`absolute top-0 right-0 ${isMobile ? "p-1" : "p-2"} z-10 flex items-center gap-1`}
        style={{ backgroundColor: "transparent" }}
      >
        {/* Navigation Buttons */}
        <div className="flex items-center gap-1">
          <button
            onClick={onZoomOut}
            className={`${isMobile ? "w-7 h-7 text-base" : "w-8 h-8 text-lg"} rounded-full border cursor-pointer flex items-center justify-center transition-all touch-manipulation`}
            style={{
              borderColor: navBorder,
              background: navBg,
              color: navText,
            }}
            onMouseEnter={(e) => {
              if (!isMobile) e.currentTarget.style.background = navHover;
            }}
            onMouseLeave={(e) => {
              if (!isMobile) e.currentTarget.style.background = navBg;
            }}
            title="Zoom Out"
          >
            −
          </button>

          <button
            onClick={onZoomIn}
            className={`${isMobile ? "w-7 h-7 text-base" : "w-8 h-8 text-lg"} rounded-full border cursor-pointer flex items-center justify-center transition-all touch-manipulation`}
            style={{
              borderColor: navBorder,
              background: navBg,
              color: navText,
            }}
            onMouseEnter={(e) => {
              if (!isMobile) e.currentTarget.style.background = navHover;
            }}
            onMouseLeave={(e) => {
              if (!isMobile) e.currentTarget.style.background = navBg;
            }}
            title="Zoom In"
          >
            +
          </button>

          <button
            onClick={onScrollLeft}
            className={`${isMobile ? "w-7 h-7 text-sm" : "w-8 h-8 text-base"} rounded-full border cursor-pointer flex items-center justify-center transition-all touch-manipulation`}
            style={{
              borderColor: navBorder,
              background: navBg,
              color: navText,
            }}
            onMouseEnter={(e) => {
              if (!isMobile) e.currentTarget.style.background = navHover;
            }}
            onMouseLeave={(e) => {
              if (!isMobile) e.currentTarget.style.background = navBg;
            }}
            title="Scroll Left"
          >
            ‹
          </button>

          <button
            onClick={onScrollRight}
            className={`${isMobile ? "w-7 h-7 text-sm" : "w-8 h-8 text-base"} rounded-full border cursor-pointer flex items-center justify-center transition-all touch-manipulation`}
            style={{
              borderColor: navBorder,
              background: navBg,
              color: navText,
            }}
            onMouseEnter={(e) => {
              if (!isMobile) e.currentTarget.style.background = navHover;
            }}
            onMouseLeave={(e) => {
              if (!isMobile) e.currentTarget.style.background = navBg;
            }}
            title="Scroll Right"
          >
            ›
          </button>

          <button
            onClick={onReset}
            className={`${isMobile ? "w-7 h-7 text-sm" : "w-8 h-8 text-base"} rounded-full border cursor-pointer flex items-center justify-center transition-all touch-manipulation`}
            style={{
              borderColor: navBorder,
              background: navBg,
              color: navText,
            }}
            onMouseEnter={(e) => {
              if (!isMobile) e.currentTarget.style.background = navHover;
            }}
            onMouseLeave={(e) => {
              if (!isMobile) e.currentTarget.style.background = navBg;
            }}
            title="Reset Chart"
          >
            ↻
          </button>
        </div>

        {/* Zoom Hint */}
        {showZoomHint && !isMobile && (
          <div className="absolute bottom-[60px] left-1/2 -translate-x-1/2 bg-[#10b981] text-white px-3 py-1.5 rounded text-[11px] pointer-events-none z-[50] border border-white/20 shadow-[0_2px_8px_rgba(0,0,0,0.3)] max-w-[90%] text-center">
            Use mouse wheel to scroll, Shift+Wheel to zoom
          </div>
        )}
      </div>

      {/* Bottom Toolbar - Timeframes and Settings */}
      <div
        className={`flex items-center ${isMobile ? "justify-center" : "justify-end"} ${isMobile ? "p-2 px-1" : "p-2 px-3 pl-[60px]"} ${isMobile ? "gap-1" : "gap-2"} flex-wrap ${isMobile ? "overflow-x-auto" : "overflow-x-visible"} touch-pan-x`}
        style={{
          borderTop: `1px solid ${navBorder}`,
          backgroundColor: navBg,
        }}
      >
        {/* Timeframe Buttons */}
        <div className={`flex items-center ${isMobile ? "gap-0.5" : "gap-1"} ${isMobile ? "ml-0" : "ml-auto"} flex-nowrap`}>
          {timeframes.map((timeframe) => {
            const isActive = selectedTimeframe === timeframe;
            return (
              <button
                key={timeframe}
                onClick={() => onTimeframeChange(timeframe)}
                className={`${isMobile ? "px-2 py-1 text-[11px]" : "px-3 py-1.5 text-[13px]"} rounded border cursor-pointer transition-all duration-200 whitespace-nowrap touch-manipulation ${isActive ? "font-semibold" : "font-medium"}`}
                style={{
                  borderColor: navBorder,
                  background: isActive ? btnActive : "transparent",
                  color: isActive ? btnActiveText : navText,
                }}
              >
                {timeframe}
              </button>
            );
          })}
        </div>

        {/* Settings and Info */}
        <div className={`flex items-center ${isMobile ? "gap-1" : "gap-2"} flex-wrap ${isMobile ? "ml-auto" : "ml-0"}`}>
          {/* GMT Time */}
          {!isMobile && gmtTime && (
            <div className="text-xs font-mono flex flex-col items-end leading-[1.3]" style={{ color: navText }}>
              <div className="font-semibold text-[13px]">{gmtTime} GMT</div>
              {gmtDate && <div className="text-[10px] opacity-80 mt-[1px]">{gmtDate}</div>}
            </div>
          )}

          {/* Percentage View */}
          <button
            onClick={onPercentageViewToggle}
            className={`${isMobile ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-xs"} rounded border cursor-pointer touch-manipulation bg-transparent`}
            style={{
              borderColor: navBorder,
              background: isPercentageView ? btnActive : "transparent",
              color: isPercentageView ? btnActiveText : navText,
            }}
            title="Percentage View"
          >
            %
          </button>

          {/* Logarithmic Scale */}
          <button
            onClick={onLogScaleToggle}
            className={`${isMobile ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-xs"} rounded border cursor-pointer touch-manipulation bg-transparent`}
            style={{
              borderColor: navBorder,
              background: isLogScale ? btnActive : "transparent",
              color: isLogScale ? btnActiveText : navText,
            }}
            title="Logarithmic Scale"
          >
            log
          </button>

          {/* Auto Scale */}
          <button
            onClick={onAutoScaleToggle}
            className={`${isMobile ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-xs"} rounded border cursor-pointer touch-manipulation bg-transparent`}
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
    </>
  );
};

