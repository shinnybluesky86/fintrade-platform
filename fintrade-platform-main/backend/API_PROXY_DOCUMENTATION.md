# 🚀 FinTrade Platform - API Proxy Service

Transform your trading platform into a powerful API proxy service for external projects. This service aggregates data from multiple sources (Twelve Data, Polygon, FMP, Yahoo) and provides clean, cached endpoints for unlimited usage.

## 🌟 **Why Use This API Proxy?**

- **🚫 Bypass Rate Limits**: Use your platform's API keys across multiple projects
- **⚡ Ultra-Fast Performance**: Multi-source aggregation with intelligent caching
- **🔄 Automatic Failover**: Multiple data sources ensure reliability
- **📊 Rich Data**: Prices, candles, market overviews, and real-time streams
- **🛡️ Rate Limiting**: Built-in protection for your infrastructure

## 🔗 **Base URL**
```
https://your-domain.com/api/proxy
```

## 📋 **Available Endpoints**

### 1. **Ultra-Fast Prices** 
Get real-time prices for multiple symbols with multi-source aggregation.

```http
GET /api/proxy/prices?symbols=EURUSD,GBPUSD,BTCUSD&format=detailed
```

**Parameters:**
- `symbols` (required): Comma-separated list of trading symbols
- `format` (optional): `simple` or `detailed` (default: detailed)
- `sources` (optional): Comma-separated sources (twelve_data,polygon,fmp,yahoo)

**Response (Detailed):**
```json
{
  "prices": {
    "EURUSD": {
      "price": 1.16131,
      "source": "twelve_data",
      "timestamp": 1704115200000
    },
    "GBPUSD": {
      "price": 1.25432,
      "source": "polygon", 
      "timestamp": 1704115200000
    }
  },
  "timestamp": 1704115200000,
  "count": 2,
  "sources": ["twelve_data", "polygon"],
  "cache_status": "hit"
}
```

**Response (Simple):**
```json
{
  "prices": {
    "EURUSD": 1.16131,
    "GBPUSD": 1.25432,
    "BTCUSD": 43250.50
  },
  "timestamp": 1704115200000,
  "count": 3
}
```

### 2. **Historical Candles**
Get historical candle data for charting and analysis.

```http
GET /api/proxy/candles?symbol=EURUSD&interval=5&limit=100&source=twelve_data
```

**Parameters:**
- `symbol` (required): Trading symbol (e.g., EURUSD, BTCUSD)
- `interval` (optional): Time interval (`1`, `5`, `15`, `30`, `60`, `240`, `D`, `W`, `M`)
- `limit` (optional): Number of candles (1-1000, default: 100)
- `source` (optional): Data source (`twelve_data` or `polygon`)

**Response:**
```json
{
  "symbol": "EURUSD",
  "interval": "5",
  "candles": [
    {
      "time": 1704115200000,
      "open": 1.16100,
      "high": 1.16150,
      "low": 1.16050,
      "close": 1.16131,
      "volume": 1250000
    }
  ],
  "count": 100,
  "timestamp": 1704115200000,
  "source": "twelve_data",
  "cache_status": "hit"
}
```

### 3. **Market Overview**
Get comprehensive market overview with multiple symbols.

```http
GET /api/proxy/market-overview?symbols=EURUSD,GBPUSD,BTCUSD&include_candles=true
```

**Parameters:**
- `symbols` (optional): Comma-separated symbols (defaults to major pairs)
- `include_candles` (optional): Include candle data (`true` or `false`)

**Response:**
```json
{
  "timestamp": 1704115200000,
  "symbols": [
    {
      "symbol": "EURUSD",
      "price": 1.16131,
      "source": "twelve_data",
      "change": 0.0005,
      "candles": [...]
    }
  ],
  "total_symbols": 14,
  "successful_prices": 14,
  "sources_used": ["twelve_data", "polygon", "fmp"]
}
```

### 4. **API Status**
Check API health and cache status.

```http
GET /api/proxy/status
```

**Response:**
```json
{
  "status": "operational",
  "timestamp": 1704115200000,
  "cache": {
    "size": 45,
    "keys": ["prices_EURUSD,GBPUSD", "candles_EURUSD_5_100"],
    "total_keys": 45
  },
  "endpoints": [
    "GET /api/proxy/prices - Ultra-fast price data",
    "GET /api/proxy/candles - Historical candle data",
    "GET /api/proxy/market-overview - Complete market overview",
    "GET /api/proxy/status - API health status"
  ],
  "rate_limit": "100 requests per minute per IP",
  "sources": ["twelve_data", "polygon", "fmp", "yahoo"]
}
```

## 🚀 **Usage Examples**

### **JavaScript/Node.js**
```javascript
// Simple price fetch
const response = await fetch('https://your-domain.com/api/proxy/prices?symbols=EURUSD,GBPUSD&format=simple');
const data = await response.json();
console.log(data.prices); // { EURUSD: 1.16131, GBPUSD: 1.25432 }

// Historical candles
const candles = await fetch('https://your-domain.com/api/proxy/candles?symbol=EURUSD&interval=5&limit=50');
const candleData = await candles.json();
console.log(candleData.candles); // Array of OHLCV data
```

### **Python**
```python
import requests

# Get prices
response = requests.get('https://your-domain.com/api/proxy/prices', params={
    'symbols': 'EURUSD,GBPUSD,BTCUSD',
    'format': 'simple'
})
prices = response.json()['prices']
print(f"EURUSD: {prices['EURUSD']}")

# Get market overview
overview = requests.get('https://your-domain.com/api/proxy/market-overview').json()
for symbol in overview['symbols']:
    print(f"{symbol['symbol']}: {symbol['price']}")
```

### **PHP**
```php
<?php
// Get prices
$response = file_get_contents('https://your-domain.com/api/proxy/prices?symbols=EURUSD,GBPUSD&format=simple');
$data = json_decode($response, true);
echo "EURUSD: " . $data['prices']['EURUSD'];

// Get candles
$candles = file_get_contents('https://your-domain.com/api/proxy/candles?symbol=EURUSD&interval=5&limit=100');
$candleData = json_decode($candles, true);
foreach($candleData['candles'] as $candle) {
    echo "Time: " . date('Y-m-d H:i:s', $candle['time']/1000) . " Close: " . $candle['close'];
}
?>
```

## ⚡ **Performance Features**

### **Intelligent Caching**
- **Price Data**: 1-second cache (ultra-fast updates)
- **Candle Data**: 5-second cache (reduces API calls)
- **Market Overview**: 10-second cache (comprehensive data)

### **Multi-Source Aggregation**
- **Primary**: Twelve Data (most reliable)
- **Secondary**: Polygon (real-time forex)
- **Tertiary**: Financial Modeling Prep (stocks)
- **Fallback**: Yahoo Finance (free backup)

### **Rate Limiting**
- **100 requests per minute** per IP address
- **Automatic retry headers** included
- **Graceful degradation** when limits exceeded

## 🔧 **Integration Tips**

### **1. Error Handling**
```javascript
try {
  const response = await fetch('/api/proxy/prices?symbols=EURUSD');
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  const data = await response.json();
} catch (error) {
  console.error('API Error:', error.message);
}
```

### **2. Caching Strategy**
```javascript
// Check cache status in response
if (data.cache_status === 'hit') {
  console.log('Data served from cache - ultra fast!');
} else {
  console.log('Data fetched fresh from sources');
}
```

### **3. Batch Requests**
```javascript
// Get multiple symbols in one request
const symbols = ['EURUSD', 'GBPUSD', 'USDJPY', 'BTCUSD', 'XAUUSD'];
const response = await fetch(`/api/proxy/prices?symbols=${symbols.join(',')}`);
const data = await response.json();
```

## 🛡️ **Security & Limits**

- **Rate Limiting**: 100 requests/minute per IP
- **CORS Enabled**: Works with web applications
- **No Authentication Required**: Public endpoints
- **Automatic Failover**: Multiple data sources
- **Cache Protection**: Reduces load on your infrastructure

## 📊 **Monitoring**

Use the `/api/proxy/status` endpoint to monitor:
- Cache hit rates
- Active data sources
- API health status
- Rate limit status

## 🚀 **Getting Started**

1. **Deploy your platform** with the new proxy routes
2. **Test the endpoints** using the examples above
3. **Integrate into your projects** using the provided code samples
4. **Monitor usage** via the status endpoint
5. **Scale as needed** - the proxy handles multiple projects simultaneously

## 💡 **Pro Tips**

- **Use batch requests** to get multiple symbols at once
- **Check cache_status** to optimize your requests
- **Implement retry logic** for production applications
- **Monitor rate limits** to avoid hitting limits
- **Use simple format** for basic price needs (faster response)

---

**🎯 Your trading platform is now a powerful API proxy service! Use it across unlimited projects while bypassing API rate limits.**
