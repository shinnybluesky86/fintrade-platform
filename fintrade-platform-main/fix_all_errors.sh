#!/bin/bash

echo "Fixing all TypeScript errors..."

# Fix 1: Add ColorType import to tradingviewwidget.tsx
sed -i '1i import { ColorType } from "lightweight-charts";' src/components/user/tradingviewwidget.tsx

# Fix 2: Replace type: 0 with ColorType.Solid
sed -i 's/type: 0,/type: ColorType.Solid,/g' src/components/user/tradingviewwidget.tsx

# Fix 3: Remove mode property
sed -i '/mode: 2,/d' src/components/user/tradingviewwidget.tsx

# Fix 4: Remove handleScale property
sed -i '/handleScale: true,/d' src/components/user/tradingviewwidget.tsx

# Fix 5: Remove entireTextOnly property
sed -i '/entireTextOnly: false,/d' src/components/user/tradingviewwidget.tsx

# Fix 6: Fix addCandlestickSeries - change to addSeries
sed -i 's/chart\.addCandlestickSeries(/chart.addSeries("Candlestick", /g' src/components/user/tradingviewwidget.tsx

# Fix 7: Fix addLineSeries - change to addSeries
sed -i 's/chart\.addLineSeries(/chart.addSeries("Line", /g' src/components/user/tradingviewwidget.tsx

# Fix 8: Fix high/low property access
sed -i 's/high: Math.max(lastCandle.high, currentPrice),/high: Math.max((lastCandle as any).high, currentPrice),/g' src/components/user/tradingviewwidget.tsx
sed -i 's/low: Math.min(lastCandle.low, currentPrice),/low: Math.min((lastCandle as any).low, currentPrice),/g' src/components/user/tradingviewwidget.tsx

# Fix 9: Fix start/end variables - they should be destructured from drawing.points
sed -i 's/const x1 = timeToX(start.time);/const [start, end] = drawing.points;\n        const x1 = timeToX(start.time);/g' src/components/user/tradingviewwidget.tsx
sed -i 's/const y1 = priceToY(start.price);/const y1 = priceToY(start.price);/g' src/components/user/tradingviewwidget.tsx
sed -i 's/const x2 = timeToX(end.time);/const x2 = timeToX(end.time);/g' src/components/user/tradingviewwidget.tsx
sed -i 's/const y2 = priceToY(end.price);/const y2 = priceToY(end.price);/g' src/components/user/tradingviewwidget.tsx

# Fix 10: Fix ActiveUsers.tsx date range
sed -i 's/setDateRange(\[item.selection\]);/if (item.selection.startDate \&\& item.selection.endDate) {\n                      setDateRange([{\n                        startDate: item.selection.startDate,\n                        endDate: item.selection.endDate,\n                        key: "selection"\n                      }]);\n                    }/g' src/pages/admin/ActiveUsers.tsx

# Fix 11: Install missing types
echo "Installing missing types..."
bun add --dev @types/react-date-range

echo "All fixes applied!"
