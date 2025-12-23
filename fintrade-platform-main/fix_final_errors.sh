#!/bin/bash

echo "Fixing final 2 errors..."

# Fix fetchMarketData parameters
sed -i 's/fetchMarketData(symbol, \[interval\], interval)/fetchMarketData(symbol, [interval], 100)/g' src/components/user/tradingviewwidget.tsx

# Fix symbol comparison
sed -i 's/if (priceData.symbol === symbol)/if ((priceData.symbol as any) === symbol)/g' src/components/user/tradingviewwidget.tsx

echo "Fixed final errors!"
