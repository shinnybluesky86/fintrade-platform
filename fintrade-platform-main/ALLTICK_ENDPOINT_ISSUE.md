# AllTick API Endpoint Issue

## Problem
The AllTick API is returning **404 Route Not Found** errors for all requests.

## Current Endpoint Format
- Forex: `https://quote.alltick.io/quote-forex-b-api/quote`
- Commodities: `https://quote.alltick.io/quote-commodity-b-api/quote`
- Stocks: `https://quote.alltick.io/quote-stock-b-api/quote`

## Error Response
```json
{
  "error_msg": "404 Route Not Found"
}
```

## Status
**TEMPORARILY DISABLED** - AllTick integration is disabled and system falls back to Twelve Data API for all categories until the correct endpoint format is confirmed.

## Next Steps
1. **Verify AllTick API Documentation**: Check the official AllTick API docs at https://en.apis.alltick.co/ to confirm:
   - Correct endpoint URL format
   - Correct HTTP method (GET vs POST)
   - Correct request parameter format
   - Correct authentication method

2. **Test Endpoint Formats**: The code now tries multiple formats:
   - POST with `/quote` endpoint
   - GET with `/quote` endpoint
   - Alternative endpoints: `/price`, base path without suffix

3. **Check API Key**: Verify the API key `26d87aee845e06d49a1ffe8a3f8f3e53-c-app` is valid and has access to:
   - Forex data
   - Commodities data
   - Stocks data

4. **Verify Request Format**: Based on the example in the docs, the request format might need to be:
   ```javascript
   {
     token: "API_KEY",
     query: JSON.stringify({
       data: {
         code: "SYMBOL"
       }
     })
   }
   ```

## Possible Solutions
1. **Endpoint might be different**: 
   - Maybe `/quote` should be `/price` or `/tick` or something else
   - Maybe the base path structure is different

2. **HTTP Method**: 
   - Maybe it requires POST with body instead of query params
   - Maybe it requires GET with different param structure

3. **API Version**: 
   - Maybe the endpoint path includes a version number
   - Maybe the API structure changed

## Current Workaround
The system automatically falls back to Twelve Data API when AllTick fails, so the application continues to work normally. Once the correct AllTick endpoint format is confirmed, the integration can be re-enabled.

## To Re-enable AllTick
1. Find the correct endpoint format from AllTick API documentation
2. Update `getAllTickEndpoint()` function in `backend/src/services/alltick.ts`
3. Update request format if needed
4. Test with a single symbol first
5. Set `useAllTick = true` in `backend/src/services/dataProxy.ts` (line ~637)

---

**Recent fixes implemented (automation):**
- WebSocket host rotation: the service now automatically tries `quote.alltick.co` and `quote.alltick.io` when a 404 is encountered.
- HTTP requests now honor 429 Retry-After headers and apply a global cooldown to avoid spamming the API.
- AllTick price/candles code invalid responses (ret=600 / "code invalid") will now be surfaced so the system can fall back to Twelve Data.
- `getCandles()` now falls back to Twelve Data when AllTick mapping is not available, preventing empty chart failures.

These changes should reduce 404/429/code-invalid failures and make charts render reliably by falling back to Twelve Data when necessary.

