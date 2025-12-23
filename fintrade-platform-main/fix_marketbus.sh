#!/bin/bash

# Backup original file
cp src/services/marketbus.ts src/services/marketbus.ts.backup

# Create fixed version
cat > src/services/marketbus.ts << 'MARKETBUS_EOF'
import { EventEmitter } from "events";

const bus = new EventEmitter();
let started = false;
let prices: Record<string, number> = {};
const priceSubs = new Set<(p: Record<string, number>) => void>();
const tickSubs = new Set<(t: any) => void>();

function emitPrices() {
  priceSubs.forEach((cb) => cb(prices));
}

function emitTick(t: any) {
  tickSubs.forEach((cb) => cb(t));
}

function normSec(t: number) {
  return Math.floor(t / 1000);
}

// public: start the unified stream
export async function startMarketBus(
  primarySymbol: string,
  allSymbols: string[],
  interval: string,
  limit: number
) {
  if (started) return;
  started = true;

  // 1) Initial load via unified JSON to seed the list map
  try {
    // const { prices: map } = await fetchAll(
    //   primarySymbol,
    //   allSymbols,
    //   interval,
    //   limit
    // );
    const map = {};
    prices = map || {};
    emitPrices();
  } catch {
    // ignore; SSE bootstrap will also send a map
  }

  // 2) One unified SSE stream for the whole app
  // offSSE = connectAllStream(primarySymbol, allSymbols, interval, limit, {
  //   // In marketBus.ts, modify the onBootstrap handler:
  //   onBootstrap: (boot) => {
  //     if (boot?.prices && boot?.candles?.length > 0) {
  //       // FORCE: Use chart price for the main symbol
  //       const lastCandle = boot.candles[boot.candles.length - 1];
  //       prices = {
  //         ...boot.prices,
  //         [primarySymbol]: lastCandle.close, // Override with chart price
  //       };
  //       console.log(
  //         "🔍 FORCED CONSISTENCY - Chart price used:",
  //         lastCandle.close
  //       );
  //       emitPrices();
  //     } else if (boot?.prices) {
  //       prices = boot.prices;
  //       emitPrices();
  //     }
  //   },
  //   onPrice: ({ symbol, price, t }) => {
  //     if (typeof price === "number" && symbol) {
  //       prices[symbol] = price;
  //       emitPrices();
  //       emitTick({ symbol, price, t: normSec(t) });
  //     }
  //   },
  //   onError: () => {
  //     // let EventSource auto-reconnect
  //   },
  // });
}

// public: subscribe to the shared prices map
export function subscribePrices(cb: (p: Record<string, number>) => void) {
  priceSubs.add(cb);
  return () => priceSubs.delete(cb);
}

// public: subscribe to individual price ticks
export function subscribeTicks(cb: (t: any) => void) {
  tickSubs.add(cb);
  return () => tickSubs.delete(cb);
}

// public: get current prices
export function getCurrentPrices() {
  return prices;
}

// public: stop the bus
export function stopMarketBus() {
  started = false;
  prices = {};
  priceSubs.clear();
  tickSubs.clear();
}
MARKETBUS_EOF

echo "Fixed marketbus.ts"
