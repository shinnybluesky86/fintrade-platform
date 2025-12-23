/**
 * TradingView Chart Module
 * Centralized exports for the refactored chart components
 * 
 * Note: The main TradingViewWidget component is still in the parent directory
 * and will be gradually migrated to use these new modules.
 */

// Export sub-components
export { ChartControls } from "./components/ChartControls";
export { ChartToolbar } from "./components/ChartToolbar";
export { ChartOverlay } from "./components/ChartOverlay";
export { ChartNavigation } from "./components/ChartNavigation";
export { PriceDisplay } from "./components/PriceDisplay";
export { LeftToolbar } from "./components/LeftToolbar";
export { ChartContainer } from "./components/ChartContainer";
export { BottomToolbar } from "./components/BottomToolbar";
export { ChartLoadingState } from "./components/ChartLoadingState";
export { ChartEmptyState } from "./components/ChartEmptyState";
export { ChartCanvas } from "./components/ChartCanvas";
export { ChartHint } from "./components/ChartHint";

// Export types
export * from "./types";

// Export utilities
export * from "./utils";

// Export configuration
export * from "./chartConfig";

// Export hooks
export { useChartData } from "./hooks/useChartData";
export { useRealtimeUpdates } from "./hooks/useRealtimeUpdates";
export { useChartTheme, type ThemeStyles } from "./hooks/useChartTheme";
export { useMobileDetection } from "./hooks/useMobileDetection";
export { useChartInitialization } from "./hooks/useChartInitialization";
export { useChartEvents } from "./hooks/useChartEvents";

// Export constants
export * from "./constants";

