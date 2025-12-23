/**
 * Left Toolbar Component
 * Contains interval selector, chart types, drawing tools, and indicators
 */

import type React from "react";
import { ChartType, Tool, type IntervalKey } from "../types";
import { INTERVALS } from "../constants";

interface LeftToolbarProps {
  selectedInterval: IntervalKey;
  onIntervalChange: (interval: IntervalKey) => void;
  chartType: ChartType;
  onChartTypeChange: (type: ChartType) => void;
  tool: Tool;
  onToolChange: (tool: Tool) => void;
  emaOn: boolean;
  onEmaToggle: () => void;
  onClearDrawings: () => void;
  isMobile: boolean;
}

export const LeftToolbar: React.FC<LeftToolbarProps> = ({
  selectedInterval,
  onIntervalChange,
  chartType,
  onChartTypeChange,
  tool,
  onToolChange,
  emaOn,
  onEmaToggle,
  onClearDrawings,
  isMobile,
}) => {
  if (isMobile) return null;

  return (
    <div className="w-12 flex flex-col items-center py-2 gap-2 overflow-hidden transition-all duration-300 dark:bg-[#0E1626] bg-[#F8F9FA] border-r dark:border-white/10 border-black/10">
      {/* Time Interval Dropdown */}
      <div className="relative w-9 h-9">
        <select
          value={selectedInterval}
          onChange={(e) => onIntervalChange(e.target.value as IntervalKey)}
          className="w-full h-full p-0.5 rounded border dark:border-white/10 border-black/10 dark:bg-[#1A1F2E] bg-white dark:text-[#E5E7EB] text-[#111827] text-[10px] cursor-pointer [writing-mode:vertical-rl] [text-orientation:mixed] appearance-none [-webkit-appearance:none] [-moz-appearance:none] pl-1"
        >
          {INTERVALS.map((iv) => (
            <option key={iv.value} value={iv.value}>
              {iv.label}
            </option>
          ))}
        </select>
      </div>

      {/* Chart Type Selector */}
      <div className="flex flex-col gap-1">
        <button
          onClick={() => onChartTypeChange(ChartType.Candlestick)}
          className={`w-8 h-8 rounded border dark:border-white/10 border-black/10 cursor-pointer text-sm flex items-center justify-center ${
            chartType === ChartType.Candlestick
              ? "bg-[#00D4FF] text-black font-semibold"
              : "bg-transparent dark:text-[#E5E7EB] text-[#111827] font-normal"
          }`}
          title="Candlestick"
        >
          ▓
        </button>
        <button
          onClick={() => onChartTypeChange(ChartType.Line)}
          className={`w-8 h-8 rounded border dark:border-white/10 border-black/10 cursor-pointer text-sm flex items-center justify-center ${
            chartType === ChartType.Line
              ? "bg-[#00D4FF] text-black font-semibold"
              : "bg-transparent dark:text-[#E5E7EB] text-[#111827] font-normal"
          }`}
          title="Line"
        >
          ─
        </button>
        <button
          onClick={() => onChartTypeChange(ChartType.Area)}
          className={`w-8 h-8 rounded border dark:border-white/10 border-black/10 cursor-pointer text-sm flex items-center justify-center ${
            chartType === ChartType.Area
              ? "bg-[#00D4FF] text-black font-semibold"
              : "bg-transparent dark:text-[#E5E7EB] text-[#111827] font-normal"
          }`}
          title="Area"
        >
          ▄
        </button>
      </div>

      {/* Drawing Tools */}
      <div className="flex flex-col gap-1">
        <button
          onClick={() => onToolChange(Tool.Crosshair)}
          className={`w-8 h-8 rounded border dark:border-white/10 border-black/10 cursor-pointer text-base flex items-center justify-center ${
            tool === Tool.Crosshair
              ? "bg-[#00D4FF] text-black"
              : "bg-transparent dark:text-[#E5E7EB] text-[#111827]"
          }`}
          title="Crosshair"
        >
          ✕
        </button>
        <button
          onClick={() => onToolChange(Tool.Trendline)}
          className={`w-8 h-8 rounded border dark:border-white/10 border-black/10 cursor-pointer text-base flex items-center justify-center ${
            tool === Tool.Trendline
              ? "bg-[#00D4FF] text-black"
              : "bg-transparent dark:text-[#E5E7EB] text-[#111827]"
          }`}
          title="Trendline"
        >
          ╱
        </button>
        <button
          onClick={() => onToolChange(Tool.Horizontal)}
          className={`w-8 h-8 rounded border dark:border-white/10 border-black/10 cursor-pointer text-base flex items-center justify-center ${
            tool === Tool.Horizontal
              ? "bg-[#00D4FF] text-black"
              : "bg-transparent dark:text-[#E5E7EB] text-[#111827]"
          }`}
          title="Horizontal Line"
        >
          ─
        </button>
      </div>

      {/* Indicators Toggle */}
      <button
        onClick={onEmaToggle}
        className={`w-8 h-8 rounded border dark:border-white/10 border-black/10 cursor-pointer text-base flex items-center justify-center ${
          emaOn
            ? "bg-[#00D4FF] text-black"
            : "bg-transparent dark:text-[#E5E7EB] text-[#111827]"
        }`}
        title="EMA Indicator"
      >
        E
      </button>

      {/* Clear Drawings */}
      <button
        onClick={onClearDrawings}
        className="w-8 h-8 rounded border dark:border-white/10 border-black/10 bg-transparent dark:text-[#E5E7EB] text-[#111827] cursor-pointer text-base flex items-center justify-center"
        title="Clear Drawings"
      >
        🗑️
      </button>
    </div>
  );
};

