# AllTick API Integration

## Overview
This document describes the integration of AllTick API for Forex, Commodities, and Stocks data, while keeping Twelve Data API for Crypto.

## Changes Made

### 1. Configuration (`backend/src/config/keys.ts`)
- Added `alltickKey` to CONFIG
- Default value: `26d87aee845e06d49a1ffe8a3f8f3e53-c-app`
- Can be overridden via `ALLTICK_KEY` environment variable

### 2. AllTick Service (`backend/src/services/alltick.ts`)
New service file that handles:
- **Symbol Translation**: Converts symbols to AllTick format
  - Forex: `EUR/USD` → `EURUSD` (removes slash)
  - Commodities: `XAU/USD` → `XAUUSD` (removes slash)
  - Stocks: `AAPL` → `AAPL.US` (adds exchange suffix)
- **Price Fetching**: `fetchAllTickPrice()` and `fetchAllTickBatchPrices()`
- **Candles Fetching**: `fetchAllTickCandles()` for historical data
- **Rate Limiting**: Respects 60 requests per minute limit (1 per second)

### 3. Data Proxy Updates (`backend/src/services/dataProxy.ts`)
- Modified `fetchBatchPrices()` to accept optional `category` parameter
- Routes requests based on category:
  - **AllTick API**: Forex, Commodities, Stocks
  - **Twelve Data API**: Crypto (and fallback)

### 4. Market Routes Updates (`backend/src/routes/market.ts`)
- Updated `fetchBatchPricesForSymbols()` to accept and pass category
- Sequential processing for AllTick (respects rate limits)
- Parallel processing for Twelve Data (as before)
- Category is determined from query parameter or symbol metadata

## API Routing Logic

```
Category Detection:
├── Forex → AllTick API
├── Commodities → AllTick API
├── Stocks → AllTick API
└── Crypto → Twelve Data API (unchanged)
```

## AllTick API Endpoints

Based on category:
- **Forex**: `https://quote.alltick.io/quote-forex-b-api/price`
- **Commodities**: `https://quote.alltick.io/quote-commodity-b-api/price`
- **Stocks**: `https://quote.alltick.io/quote-stock-b-api/price`

## Rate Limits

- **AllTick**: 60 API calls per minute (1 per second)
  - Implemented sequential processing with 1-second delays
  - Request queue system to manage rate limits
- **Twelve Data**: Unchanged (existing rate limits apply)

## Symbol Format Conversion

### Forex Examples:
- `EUR/USD` → `EURUSD`
- `GBP/USD` → `GBPUSD`
- `USD/JPY` → `USDJPY`

### Commodities Examples:
- `XAU/USD` → `XAUUSD`
- `XAG/USD` → `XAGUSD`
- `WTI/USD` → `WTIUSD`

### Stocks Examples:
- `AAPL` → `AAPL.US`
- `TSLA` → `TSLA.US`
- `MSFT` → `MSFT.US`

## Error Handling

- AllTick API errors are logged with detailed information
- Falls back to Twelve Data API if AllTick fails
- Continues processing other symbols even if one fails

## Testing

To test the integration:

1. **Forex Category**:
   ```bash
   curl "http://localhost:8081/api/market/prices?category=Forex"
   ```

2. **Commodities Category**:
   ```bash
   curl "http://localhost:8081/api/market/prices?category=Commodities"
   ```

3. **Stocks Category**:
   ```bash
   curl "http://localhost:8081/api/market/prices?category=Stocks"
   ```

4. **Crypto Category** (should still use Twelve Data):
   ```bash
   curl "http://localhost:8081/api/market/prices?category=Crypto"
   ```

## Environment Variables

Add to `.env` file (optional, defaults are set):
```env
ALLTICK_KEY=26d87aee845e06d49a1ffe8a3f8f3e53-c-app
```

## Notes

- AllTick API key is hardcoded as default but can be overridden via environment variable
- Crypto symbols continue to use Twelve Data API (unchanged behavior)
- Historical candles (kline) support is implemented but may need endpoint adjustments based on actual AllTick API response format
- The integration maintains backward compatibility with existing Twelve Data usage

## Future Improvements

1. Test AllTick API response formats and adjust parsing logic if needed
2. Implement WebSocket support for AllTick (if available)
3. Add caching for AllTick responses similar to Twelve Data
4. Monitor rate limit usage and optimize batch processing

