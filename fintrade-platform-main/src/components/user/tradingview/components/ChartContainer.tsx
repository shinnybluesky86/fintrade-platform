/**
 * Chart Container Component
 * Main chart area with loading states, canvas, and overlays
 */

import type React from "react";
import type { RefObject } from "react";
import type { IChartApi, ISeriesApi } from "lightweight-charts";
import type { Tool, CrosshairData } from "../types";
import type { Candle } from "../../../../services/api";
import { ChartLoadingState } from "./ChartLoadingState";
import { ChartEmptyState } from "./ChartEmptyState";
import { ChartCanvas } from "./ChartCanvas";
import { ChartOverlay } from "./ChartOverlay";
import { ChartNavigation } from "./ChartNavigation";
import { PriceDisplay } from "./PriceDisplay";
import { ChartHint } from "./ChartHint";
import type { ThemeStyles } from "../hooks/useChartTheme";

interface ChartContainerProps {
  wrapRef: RefObject<HTMLDivElement>;
  canvasRef: RefObject<HTMLCanvasElement>;
  chartRef: RefObject<IChartApi | null>;
  lastFetchedCandlesRef: RefObject<Candle[] | null>;
  tool: Tool;
  chartReady: boolean;
  isMarketDataLoading: boolean;
  loadingMore: boolean;
  marketData: any;
  symbol: string;
  currentPrice: number | null;
  priceChange: number;
  priceChangePercent: number;
  crosshairData: CrosshairData;
  showZoomHint: boolean;
  themeStyles: ThemeStyles;
  isMobile: boolean;
  onCanvasClick: (e: React.MouseEvent) => void;
  onCanvasMouseDown: (e: React.MouseEvent) => void;
  onCanvasMouseMove: (e: React.MouseEvent) => void;
  onCanvasMouseUp: () => void;
  onCanvasMouseLeave: () => void;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  wrapRef,
  canvasRef,
  chartRef,
  lastFetchedCandlesRef,
  tool,
  chartReady,
  isMarketDataLoading,
  loadingMore,
  marketData,
  symbol,
  currentPrice,
  priceChange,
  priceChangePercent,
  crosshairData,
  showZoomHint,
  themeStyles,
  isMobile,
  onCanvasClick,
  onCanvasMouseDown,
  onCanvasMouseMove,
  onCanvasMouseUp,
  onCanvasMouseLeave,
}) => {
  // console.log("crosshairData", crosshairData);
  return (
    <div
      className={`flex-1 relative flex flex-col ${
        isMobile ? "w-full" : "w-auto"
      } min-w-0 overflow-hidden`}
    >
      {/* Current Price Display */}
      {currentPrice !== null && (
        <PriceDisplay
          symbol={symbol}
          currentPrice={currentPrice}
          priceChange={priceChange}
          priceChangePercent={priceChangePercent}
          isMobile={isMobile}
        />
      )}

      <div
        className="relative flex-1 min-h-0 w-full h-full"
        data-chart-container
        onMouseLeave={onCanvasMouseLeave}
        style={{
          position: 'relative',
          flex: 1,
          width: '100%',
          height: '100%',
          minHeight: 0,
          overflow: 'hidden',
        }}
      >
        {/* Loading State */}
        <ChartLoadingState
          chartReady={chartReady}
          loadingMore={loadingMore}
          isMarketDataLoading={isMarketDataLoading}
          hasExistingData={!!marketData && (!!marketData.candles?.length || !!marketData.currentPrice)}
          symbol={symbol}
        />

        {/* Empty State */}
        {chartReady &&
          !isMarketDataLoading &&
          marketData &&
          (!marketData.candles || marketData.candles.length === 0) && (
            <ChartEmptyState
              symbol={symbol}
              currentPrice={marketData.currentPrice}
            />
          )}

        {/* Chart Wrapper */}
        <div
          ref={wrapRef}
          className="absolute inset-0 w-full h-full overflow-hidden z-1"
          style={{
            width: '100%',
            height: '100%',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
        />

        {/* Canvas Overlay */}
        <ChartCanvas
          canvasRef={canvasRef}
          tool={tool}
          onClick={onCanvasClick}
          onMouseDown={onCanvasMouseDown}
          onMouseMove={onCanvasMouseMove}
          onMouseUp={onCanvasMouseUp}
          onMouseLeave={onCanvasMouseLeave}
        />

        {/* Crosshair Overlay */}
        <ChartOverlay
          crosshairData={crosshairData}
          symbol={symbol}
          isMobile={isMobile}
        />

        {/* Navigation Buttons */}
        <ChartNavigation
          chartRef={chartRef}
          lastFetchedCandlesRef={lastFetchedCandlesRef}
          themeStyles={themeStyles}
          isMobile={isMobile}
        />

        {/* Chart Hint */}
        <ChartHint
          show={showZoomHint}
          isMobile={isMobile}
          message="Use mouse wheel to scroll, Shift+Wheel to zoom"
        />
      </div>
    </div>
  );
};

