# Price Data Workflow: Twelve Data API → UI

## Overview
This document describes the complete workflow of how symbol prices flow from the Twelve Data API to the UI, including both initial data fetching and real-time updates.

---

## 🔄 Complete Workflow

### **Phase 1: Initial Data Load (HTTP REST API)**

#### Step 1: User Action
- User clicks on a category tab (e.g., "Forex" or "Commodities")
- `TradingView.tsx` → `handleCategoryChange()` sets `selectedCategory` state

#### Step 2: Frontend API Call
**File:** `src/pages/user/TradingView.tsx` (lines 93-98)
```typescript
const response = await api.get("/market/prices", {
  params: { category: selectedCategory }
});
```

#### Step 3: Backend Route Handler
**File:** `backend/src/routes/market.ts` (lines 1051-1221)
- Route: `GET /api/market/prices?category=Forex`
- **NO DATABASE QUERY** - Uses static symbol configuration
- Gets symbols from static config file:
  ```typescript
  const { getSymbolsForCategory, getSymbolsMetadataForCategory } = await import("../config/symbols");
  const symbolList = getSymbolsForCategory(categoryParam);
  const symbolMetadata = getSymbolsMetadataForCategory(categoryParam);
  ```

#### Step 4: Batch Price Fetching
**File:** `backend/src/routes/market.ts` (lines 360-399)
- Calls `fetchBatchPricesForSymbols(symbolList)`
- Splits symbols into chunks of 100 (Twelve Data batch limit)
- Processes chunks in parallel

#### Step 5: Twelve Data API Call
**File:** `backend/src/services/dataProxy.ts` (lines 627-774)
- Function: `fetchBatchPrices(symbols: string[])`
- Translates symbols to Twelve Data format (e.g., "EUR/USD" → "EUR/USD")
- Makes HTTP request: `GET https://api.twelvedata.com/price?symbol=EUR/USD,GBP/USD,...&apikey=XXX`
- Response format: `{ "EUR/USD": { "price": "1.15826" }, ... }`
- Maps Twelve Data symbols back to original format

#### Step 6: Response Processing
**File:** `backend/src/routes/market.ts` (lines 1142-1183)
- Transforms prices: `{ symbol: { price: number } }`
- Creates symbol metadata object
- Auto-subscribes symbols to WebSocket for real-time updates
- Returns JSON response:
  ```json
  {
    "prices": { "EUR/USD": { "price": 1.15826 }, ... },
    "symbols": { "EUR/USD": { "name": "Euro/US Dollar", "category": "Forex", "spread": 0.003 } },
    "summary": { "total": 50, "successful": 48, ... }
  }
  ```

#### Step 7: Frontend State Update
**File:** `src/pages/user/TradingView.tsx` (lines 99-118)
- Extracts prices and metadata from response
- Transforms prices format: `{ symbol: { price } }` → `{ symbol: price }`
- Updates React state:
  - `setPrices(transformedPrices)`
  - `setSymbols(symbolsList)`
  - `setSymbolMetadata(symbolsMetadata)`
- Passes data to child components via props

#### Step 8: UI Rendering
**File:** `src/components/user/tradingviewleft.tsx`
- Receives prices, symbols, and metadata from parent
- Renders `TradingInstrumentsStrip` component
- Displays symbol list with prices

---

### **Phase 2: Real-Time Updates (WebSocket)**

#### Step 1: Socket.IO Connection Initialization
**File:** `src/services/marketConnector.ts` (lines 56-86)
- When category changes, `marketConnector.setActiveSymbol()` is called
- Calls `priceSocketService.initialize(category)`

#### Step 2: Frontend Socket.IO Client Setup
**File:** `src/services/priceSocket.ts` (lines 23-39, 91-114)
- Creates Socket.IO client connection to backend
- Emits `subscribe` event with category name:
  ```typescript
  this.socket.emit('subscribe', category); // e.g., "Forex"
  ```

#### Step 3: Backend Socket.IO Server Handler
**File:** `backend/src/services/priceWebSocket.ts` (lines 41-147)
- Receives `subscribe` event from client
- **NO DATABASE QUERY** - Fetches symbols from static configuration
- Stores client's subscribed symbols
- Translates symbols to Twelve Data format
- Adds symbols to global subscription set

#### Step 4: Twelve Data WebSocket Connection
**File:** `backend/src/services/priceWebSocket.ts` (lines 153-300)
- Connects to Twelve Data WebSocket: `wss://ws.twelvedata.com/v1/quotes/price?apikey=XXX`
- Subscribes to all symbols with 1-second interval:
  ```json
  {
    "action": "subscribe",
    "params": {
      "symbols": "EUR/USD,GBP/USD,XAU/USD,...",
      "interval": "1s"
    }
  }
  ```

#### Step 5: Twelve Data Price Updates
**File:** `backend/src/services/priceWebSocket.ts` (lines 191-342)
- Receives price update messages from Twelve Data WebSocket
- Message formats:
  - `{ event: 'price', symbol: 'EUR/USD', price: '1.15827', timestamp: 1234567890 }`
  - `{ symbol: 'EUR/USD', price: '1.15827', timestamp: 1234567890 }`
- Maps Twelve Data symbol format back to original format
- Validates price data (must be > 0)

#### Step 6: Backend Broadcasting
**File:** `backend/src/services/priceWebSocket.ts` (lines 417-429)
- Function: `broadcastPriceUpdate(update)`
- Broadcasts to ALL connected Socket.IO clients:
  ```typescript
  this.io.emit('price_update', {
    symbol: 'EUR/USD',
    price: 1.15827,
    timestamp: 1234567890
  });
  ```

#### Step 7: Frontend Receives Update
**File:** `src/services/priceSocket.ts` (lines 169-178)
- Listens for `price_update` events from Socket.IO
- Calls all registered callbacks with update data

#### Step 8: MarketConnector Processing
**File:** `src/services/marketConnector.ts` (lines 62-75)
- Receives price update from `priceSocketService.onPriceUpdate()`
- Updates internal prices map: `this.prices[update.symbol] = update.price`
- Notifies all price subscribers via `notifyPriceSubscribers()`

#### Step 9: Component State Update
**File:** `src/pages/user/TradingView.tsx` (lines 135-149)
- `marketConnector.subscribeToPrices()` callback receives updated prices
- Updates React state: `setPrices((prevPrices) => ({ ...prevPrices, ...priceMap }))`
- React re-renders components with new prices

#### Step 10: UI Update
**File:** `src/components/user/tradingviewleft.tsx`
- Receives updated prices via props
- `TradingInstrumentsStrip` component re-renders with new prices
- Price values update in real-time (every 1 second)

---

## 📊 Data Flow Diagram

```
┌─────────────┐
│   User      │
│  Clicks Tab │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────┐
│  Frontend: TradingView.tsx          │
│  - Calls /market/prices API         │
│  - Sets loading state               │
└──────┬──────────────────────────────┘
       │
       ▼ HTTP GET /market/prices?category=Forex
┌─────────────────────────────────────┐
│  Backend: market.ts                 │
│  - Gets symbols from static config  │
│  - NO DATABASE QUERY                │
│  - Calls fetchBatchPricesForSymbols │
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│  Backend: dataProxy.ts              │
│  - Translates symbols               │
│  - Calls Twelve Data API            │
│  - GET /price?symbol=EUR/USD,...   │
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│  Twelve Data API                    │
│  Returns: { "EUR/USD": { price } }  │
└──────┬──────────────────────────────┘
       │
       ▼ HTTP Response
┌─────────────────────────────────────┐
│  Backend: market.ts                 │
│  - Processes prices                 │
│  - Auto-subscribes to WebSocket     │
│  - Returns JSON response            │
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│  Frontend: TradingView.tsx           │
│  - Updates prices state             │
│  - Renders UI with initial prices   │
└─────────────────────────────────────┘

═══════════════════════════════════════
         REAL-TIME UPDATES
═══════════════════════════════════════

┌─────────────────────────────────────┐
│  Twelve Data WebSocket              │
│  Sends: { event: 'price', ... }     │
│  Every 1 second                     │
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│  Backend: priceWebSocket.ts         │
│  - Receives WebSocket messages      │
│  - Maps symbols                     │
│  - Broadcasts via Socket.IO         │
└──────┬──────────────────────────────┘
       │
       ▼ Socket.IO emit('price_update')
┌─────────────────────────────────────┐
│  Frontend: priceSocket.ts           │
│  - Receives price_update event      │
│  - Calls callbacks                  │
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│  Frontend: marketConnector.ts       │
│  - Updates prices map               │
│  - Notifies subscribers             │
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│  Frontend: TradingView.tsx          │
│  - Updates React state              │
│  - Triggers re-render               │
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│  UI Components                      │
│  - Display updated prices           │
│  - Real-time updates every 1s       │
└─────────────────────────────────────┘
```

---

## 🔑 Key Components

### **Backend Files:**
1. **`backend/src/routes/market.ts`**
   - HTTP endpoint: `/api/market/prices`
   - **NO DATABASE** - Fetches symbols from static configuration
   - Calls batch price fetching from Twelve Data API
   - Returns prices and metadata

2. **`backend/src/config/symbols.ts`**
   - Static symbol configuration (replaces MongoDB)
   - Contains all symbols organized by category
   - Provides metadata (name, category, spread)

2. **`backend/src/services/dataProxy.ts`**
   - `fetchBatchPrices()`: Calls Twelve Data REST API
   - `translateSymbol()`: Converts symbols to Twelve Data format
   - Handles rate limiting and caching

3. **`backend/src/services/priceWebSocket.ts`**
   - Manages Twelve Data WebSocket connection
   - Handles Socket.IO server events
   - Broadcasts price updates to all clients

### **Frontend Files:**
1. **`src/pages/user/TradingView.tsx`**
   - Main page component
   - Fetches initial prices via HTTP
   - Subscribes to real-time updates
   - Manages React state

2. **`src/services/priceSocket.ts`**
   - Socket.IO client service
   - Connects to backend Socket.IO server
   - Receives `price_update` events

3. **`src/services/marketConnector.ts`**
   - Manages price subscriptions
   - Processes price updates
   - Notifies UI components

4. **`src/components/user/tradingviewleft.tsx`**
   - Displays symbol list
   - Receives prices via props
   - Renders `TradingInstrumentsStrip`

---

## ⚙️ Configuration

### **Twelve Data API:**
- REST API: `https://api.twelvedata.com/price`
- WebSocket: `wss://ws.twelvedata.com/v1/quotes/price`
- Batch limit: 100 symbols per request
- Update interval: 1 second (WebSocket)

### **Symbol Translation:**
- Forex: `EUR/USD` → `EUR/USD` (no change)
- Commodities: `XAU/USD` → `XAU/USD` (no change)
- Stocks: `AAPL` → `AAPL` (no change)
- Indices: `I:SPX` → Skipped (not supported by Twelve Data)

---

## 🐛 Potential Issues & Debugging

### **Issue 1: Prices Not Updating in Real-Time**
- **Check:** Backend WebSocket connection to Twelve Data
- **Check:** Frontend Socket.IO connection to backend
- **Check:** `price_update` events being received
- **Logs:** Look for `[TwelveData WS]` and `[Socket.IO]` logs

### **Issue 2: Initial Prices Not Loading**
- **Check:** `/market/prices` API endpoint response
- **Check:** Twelve Data API key configuration
- **Check:** Database symbols are enabled
- **Logs:** Look for `[DB Query]` and `fetchBatchPrices` logs

### **Issue 3: Wrong Symbol Format**
- **Check:** Symbol translation in `translateSymbol()`
- **Check:** Symbol mapping in WebSocket service
- **Logs:** Look for symbol mapping logs

---

## 📝 Summary

### **New Workflow (NO DATABASE for Symbol Lists):**

1. **Initial Load:** HTTP REST API → **Static Config** → Twelve Data API → Frontend
2. **Real-Time Updates:** Twelve Data WebSocket → Backend WebSocket Service → Socket.IO → Frontend Socket.IO Client → MarketConnector → React State → UI

### **Chart Data (Still Uses MongoDB):**

- Chart historical data still uses MongoDB via `/api/market/data` endpoint
- Historical candles are stored in MongoDB for performance
- This workflow remains unchanged

The system uses a hybrid approach:
- **Static Configuration** for symbol lists (no database dependency)
- **HTTP REST API** for initial price load (fast, reliable)
- **WebSocket** for real-time updates (1-second intervals)
- **MongoDB** only for chart historical data (candles)

Both paths converge at the frontend React state, which triggers UI updates.

