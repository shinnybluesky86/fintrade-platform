/**
 * Chart Controls Component
 * Toolbar with chart type, intervals, and drawing tools
 */

import type React from "react";
import { ChartType, Tool, type IntervalKey } from "../types";

interface ChartControlsProps {
  chartType: ChartType;
  onChartTypeChange: (type: ChartType) => void;
  tool: Tool;
  onToolChange: (tool: Tool) => void;
  selectedInterval: IntervalKey;
  onIntervalChange: (interval: IntervalKey) => void;
  emaOn: boolean;
  onEmaToggle: () => void;
  isDark: boolean;
  isMobile: boolean;
}

const INTERVALS: { value: IntervalKey; label: string }[] = [
  { value: "1", label: "1m" },
  { value: "5", label: "5m" },
  { value: "30", label: "30m" },
  { value: "60", label: "1h" },
  { value: "120", label: "2h" },
  { value: "240", label: "4h" },
  { value: "D", label: "1d" },
];

export const ChartControls: React.FC<ChartControlsProps> = ({
  chartType,
  onChartTypeChange,
  tool,
  onToolChange,
  selectedInterval,
  onIntervalChange,
  emaOn,
  onEmaToggle,
  isDark,
  isMobile,
}) => {
  const navBg = isDark ? "#0E1626" : "#F8F9FA";
  const navBorder = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)";
  const navText = isDark ? "#E5E7EB" : "#111827";
  const btnActive = "#00D4FF";
  const btnActiveText = "#000000";

  return (
    <div
      className={`flex items-center ${isMobile ? "gap-1" : "gap-2"} ${isMobile ? "p-1.5" : "p-2"} flex-wrap`}
      style={{
        borderBottom: `1px solid ${navBorder}`,
        backgroundColor: navBg,
      }}
    >
      {/* Chart Type Selector */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => onChartTypeChange(ChartType.Candlestick)}
          className={`${isMobile ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm"} rounded border cursor-pointer transition-all`}
          style={{
            borderColor: navBorder,
            background: chartType === ChartType.Candlestick ? btnActive : "transparent",
            color: chartType === ChartType.Candlestick ? btnActiveText : navText,
          }}
          title="Candlestick Chart"
        >
          📊
        </button>
        <button
          onClick={() => onChartTypeChange(ChartType.Line)}
          className={`${isMobile ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm"} rounded border cursor-pointer transition-all`}
          style={{
            borderColor: navBorder,
            background: chartType === ChartType.Line ? btnActive : "transparent",
            color: chartType === ChartType.Line ? btnActiveText : navText,
          }}
          title="Line Chart"
        >
          📈
        </button>
        <button
          onClick={() => onChartTypeChange(ChartType.Area)}
          className={`${isMobile ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm"} rounded border cursor-pointer transition-all`}
          style={{
            borderColor: navBorder,
            background: chartType === ChartType.Area ? btnActive : "transparent",
            color: chartType === ChartType.Area ? btnActiveText : navText,
          }}
          title="Area Chart"
        >
          📉
        </button>
      </div>

      {/* Interval Selector */}
      <div className="flex items-center gap-1 flex-wrap">
        {INTERVALS.map((interval) => (
          <button
            key={interval.value}
            onClick={() => onIntervalChange(interval.value)}
            className={`${isMobile ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-xs"} rounded border cursor-pointer transition-all`}
            style={{
              borderColor: navBorder,
              background: selectedInterval === interval.value ? btnActive : "transparent",
              color: selectedInterval === interval.value ? btnActiveText : navText,
            }}
            title={interval.label}
          >
            {interval.label}
          </button>
        ))}
      </div>

      {/* Drawing Tools */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => onToolChange(Tool.Crosshair)}
          className={`${isMobile ? "w-7 h-7 text-sm" : "w-8 h-8 text-base"} rounded border cursor-pointer flex items-center justify-center transition-all`}
          style={{
            borderColor: navBorder,
            background: tool === Tool.Crosshair ? btnActive : "transparent",
            color: tool === Tool.Crosshair ? btnActiveText : navText,
          }}
          title="Crosshair"
        >
          ✕
        </button>
        <button
          onClick={() => onToolChange(Tool.Trendline)}
          className={`${isMobile ? "w-7 h-7 text-sm" : "w-8 h-8 text-base"} rounded border cursor-pointer flex items-center justify-center transition-all`}
          style={{
            borderColor: navBorder,
            background: tool === Tool.Trendline ? btnActive : "transparent",
            color: tool === Tool.Trendline ? btnActiveText : navText,
          }}
          title="Trendline"
        >
          ╱
        </button>
        <button
          onClick={() => onToolChange(Tool.Horizontal)}
          className={`${isMobile ? "w-7 h-7 text-sm" : "w-8 h-8 text-base"} rounded border cursor-pointer flex items-center justify-center transition-all`}
          style={{
            borderColor: navBorder,
            background: tool === Tool.Horizontal ? btnActive : "transparent",
            color: tool === Tool.Horizontal ? btnActiveText : navText,
          }}
          title="Horizontal Line"
        >
          ─
        </button>
      </div>

      {/* EMA Toggle */}
      <button
        onClick={onEmaToggle}
        className={`${isMobile ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm"} rounded border cursor-pointer transition-all`}
        style={{
          borderColor: navBorder,
          background: emaOn ? btnActive : "transparent",
          color: emaOn ? btnActiveText : navText,
        }}
        title="EMA Indicator"
      >
        EMA
      </button>
    </div>
  );
};

