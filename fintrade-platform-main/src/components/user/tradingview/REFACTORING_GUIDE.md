# TradingView Widget Refactoring Guide

This document outlines how the large `tradingviewwidget.tsx` file (2735 lines) has been split into smaller, manageable modules.

## File Structure

```
tradingview/
├── types.ts                    # All TypeScript types and enums
├── constants.ts                 # Configuration constants
├── utils.ts                     # Utility functions (sampling, formatting, etc.)
├── hooks/
│   ├── useChartTheme.ts         # Theme management
│   ├── useMobileDetection.ts    # Mobile screen detection
│   ├── useChartInitialization.ts # Chart setup and initialization (TODO)
│   ├── useChartData.ts          # Data fetching (already exists)
│   ├── useDrawingTools.ts       # Drawing functionality (TODO)
│   └── useCanvasHandlers.ts     # Canvas event handlers (TODO)
├── components/
│   ├── ChartControls.tsx       # Left toolbar (already exists)
│   ├── ChartToolbar.tsx         # Bottom toolbar (already exists)
│   └── ChartOverlay.tsx         # Canvas overlay component (TODO)
└── TradingViewWidget.tsx         # Main component (to be simplified)

```

## Completed Modules

### ✅ types.ts
- All enums (ChartType, Tool)
- All interfaces (TimeframeConfig, ChartProps, Drawing, etc.)
- Re-exports from lightweight-charts

### ✅ constants.ts
- INTERVALS array
- MAX_CHART_POINTS
- MOBILE_BREAKPOINT
- RESIZE_THROTTLE_MS

### ✅ utils.ts
- getTimeframeConfig
- sampleCandles
- filterToMax5Years
- calculateEMA
- getTimeFormatForRange
- convertCandlesToChartData
- createUpdateData
- formatTimeLabel
- formatPrice
- getChartTheme

### ✅ hooks/useChartTheme.ts
- Theme detection with MutationObserver
- Theme styles calculation

### ✅ hooks/useMobileDetection.ts
- Mobile screen detection
- Throttled resize handling

## TODO: Modules to Create

### 1. hooks/useChartInitialization.ts
Extract chart initialization logic (lines ~380-1300):
- Chart creation
- Series setup
- Crosshair subscription
- Time range subscription
- Event listeners setup

### 2. hooks/useDrawingTools.ts
Extract drawing functionality (lines ~2000-2300):
- Drawing state management
- pxToTime, pxToPrice, timeToX, priceToY functions
- drawOverlay function
- Drawing event handlers

### 3. hooks/useCanvasHandlers.ts
Extract canvas event handlers (lines ~1788-2295):
- handleCanvasClick
- handleCanvasMouseMove
- handleCanvasMouseDown
- handleCanvasMouseUp
- handleCanvasMouseLeave
- clearDrawings

### 4. components/ChartOverlay.tsx
Extract canvas overlay component:
- Canvas element
- Drawing rendering
- Overlay resize logic

## Refactoring Steps

1. **Import from modules**: Update main file to import from new modules
2. **Replace inline functions**: Replace utility functions with imports
3. **Extract hooks**: Move logic to custom hooks
4. **Extract components**: Move UI to separate components
5. **Test**: Ensure all functionality works after refactoring

## Benefits

- **Maintainability**: Smaller, focused files are easier to understand
- **Reusability**: Hooks and utilities can be reused
- **Testability**: Smaller modules are easier to test
- **Performance**: Better code splitting and tree shaking
- **Collaboration**: Multiple developers can work on different modules

