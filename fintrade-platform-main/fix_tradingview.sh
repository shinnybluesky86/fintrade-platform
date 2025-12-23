#!/bin/bash

echo "Fixing tradingviewwidget.tsx..."

# Backup original file
cp src/components/user/tradingviewwidget.tsx src/components/user/tradingviewwidget.tsx.backup

# Remove all duplicate ColorType imports
sed -i '/import { ColorType } from "lightweight-charts";/d' src/components/user/tradingviewwidget.tsx

# Add ColorType import at the top
sed -i '1i import { ColorType } from "lightweight-charts";' src/components/user/tradingviewwidget.tsx

# Fix the imports section
sed -i 's/import {/import {\n  ColorType,/g' src/components/user/tradingviewwidget.tsx

# Fix addSeries calls back to original methods
sed -i 's/chart\.addSeries("Candlestick",/chart.addCandlestickSeries(/g' src/components/user/tradingviewwidget.tsx
sed -i 's/chart\.addSeries("Line",/chart.addLineSeries(/g' src/components/user/tradingviewwidget.tsx

# Fix type: 0 to ColorType.Solid
sed -i 's/type: 0,/type: ColorType.Solid,/g' src/components/user/tradingviewwidget.tsx

# Remove problematic properties
sed -i '/mode: 2,/d' src/components/user/tradingviewwidget.tsx
sed -i '/handleScale: true,/d' src/components/user/tradingviewwidget.tsx
sed -i '/entireTextOnly: false,/d' src/components/user/tradingviewwidget.tsx

# Fix property access with type assertion
sed -i 's/lastCandle\.high/(lastCandle as any).high/g' src/components/user/tradingviewwidget.tsx
sed -i 's/lastCandle\.low/(lastCandle as any).low/g' src/components/user/tradingviewwidget.tsx

echo "Fixed tradingviewwidget.tsx"
