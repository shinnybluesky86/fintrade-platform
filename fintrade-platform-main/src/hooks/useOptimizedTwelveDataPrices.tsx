import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

// ========== OPTIMIZED TWELVE DATA PRICE HOOKS ==========

// Ultra-fast prices using optimized Twelve Data API
export function useOptimizedTwelveDataPrices(symbols: string[], updateInterval = 500) {
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [lastUpdate, setLastUpdate] = useState<number>(0);
  const [isConnected, setIsConnected] = useState(false);
  const [cacheHitRate, setCacheHitRate] = useState<string>('0%');

  // Fast price fetching with caching
  const fetchPrices = useCallback(async () => {
    try {
      const response = await axios.get(`https://daimondrock-ai.com/api/market/fast-prices`, {
        params: { symbols: symbols.join(',') },
        timeout: 2000
      });
      
      if (response.data.prices) {
        setPrices(response.data.prices);
        setLastUpdate(response.data.timestamp);
        setCacheHitRate(response.data.cache_hit_rate || '0%');
        setIsConnected(true);
      }
    } catch (error) {
      console.error('Optimized price fetch error:', error);
      setIsConnected(false);
    }
  }, [symbols]);

  // Initial fetch
  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  // Ultra-fast polling (500ms like Arabic Investing.com)
  useEffect(() => {
    const interval = setInterval(fetchPrices, updateInterval);
    return () => clearInterval(interval);
  }, [fetchPrices, updateInterval]);

  return { 
    prices, 
    lastUpdate, 
    isConnected, 
    cacheHitRate,
    refetch: fetchPrices 
  };
}

// Real-time streaming prices using SSE
export function useTwelveDataLivePrices(symbols: string[]) {
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<number>(0);

  useEffect(() => {
    if (!symbols.length) return;

    // Connect to optimized live price stream
    const params = new URLSearchParams({
      symbols: symbols.join(',')
    });

    const eventSource = new EventSource(`https://daimondrock-ai.com/api/market/live-prices?${params}`);
    
    eventSource.onopen = () => {
      console.log('🚀 Connected to optimized Twelve Data live stream');
      setIsConnected(true);
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.type === 'initial' && data.data?.prices) {
          setPrices(data.data.prices);
          setLastUpdate(data.data.timestamp);
        } else if (data.type === 'update' && data.data?.prices) {
          setPrices(data.data.prices);
          setLastUpdate(data.data.timestamp);
        }
      } catch (error) {
        console.error('Live price update error:', error);
      }
    };

    eventSource.onerror = (error) => {
      console.error('Live price stream error:', error);
      setIsConnected(false);
    };

    return () => {
      eventSource.close();
      setIsConnected(false);
    };
  }, [symbols]);

  return { prices, isConnected, lastUpdate };
}

// ========== OPTIMIZED PRICE DISPLAY COMPONENTS ==========

interface OptimizedPriceDisplayProps {
  symbol: string;
  className?: string;
  showTimestamp?: boolean;
  showCacheRate?: boolean;
}

export function OptimizedPriceDisplay({ 
  symbol, 
  className = '', 
  showTimestamp = false,
  showCacheRate = false 
}: OptimizedPriceDisplayProps) {
  const { prices, lastUpdate, isConnected, cacheHitRate } = useOptimizedTwelveDataPrices([symbol], 500);
  const price = prices[symbol] || 0;

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className={`font-mono text-lg ${isConnected ? 'text-green-500' : 'text-red-500'}`}>
        ${price.toFixed(4)}
      </span>
      {showTimestamp && (
        <span className="text-xs text-gray-500">
          {(() => {
            const d = new Date(lastUpdate);
            const hours = String(d.getUTCHours()).padStart(2, "0");
            const minutes = String(d.getUTCMinutes()).padStart(2, "0");
            const seconds = String(d.getUTCSeconds()).padStart(2, "0");
            return `${hours}:${minutes}:${seconds} UTC`;
          })()}
        </span>
      )}
      {showCacheRate && (
        <span className="text-xs text-blue-500">
          Cache: {cacheHitRate}
        </span>
      )}
      <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
    </div>
  );
}

// Gold price component optimized for Twelve Data
export function OptimizedGoldPrice() {
  const { prices, isConnected, lastUpdate } = useTwelveDataLivePrices(['XAUUSD']);

  return (
    <div className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-white p-4 rounded-lg">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold">Gold (XAU/USD)</h3>
          <p className="text-sm opacity-90">Optimized Twelve Data pricing</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold font-mono">
            ${(prices['XAUUSD'] || 0).toFixed(2)}
          </div>
          <div className={`text-sm ${isConnected ? 'text-green-200' : 'text-red-200'}`}>
            {isConnected ? 'Live' : 'Disconnected'}
          </div>
          <div className="text-xs opacity-75">
            {(() => {
              const d = new Date(lastUpdate);
              const hours = String(d.getUTCHours()).padStart(2, "0");
              const minutes = String(d.getUTCMinutes()).padStart(2, "0");
              const seconds = String(d.getUTCSeconds()).padStart(2, "0");
              return `${hours}:${minutes}:${seconds} UTC`;
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}

// ========== COMPARISON COMPONENT ==========

export function PriceComparisonDemo() {
  const { prices: optimizedPrices, isConnected: optimizedConnected } = useOptimizedTwelveDataPrices(['EURUSD', 'GBPUSD', 'XAUUSD'], 500);
  const { prices: livePrices, isConnected: liveConnected } = useTwelveDataLivePrices(['EURUSD', 'GBPUSD', 'XAUUSD']);

  return (
    <div className="p-6 bg-gray-900 text-white min-h-screen">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-center">
          🚀 Optimized Twelve Data Pricing (Like Arabic Investing.com)
        </h1>
        
        {/* Connection Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className={`p-4 rounded-lg ${optimizedConnected ? 'bg-green-600' : 'bg-red-600'}`}>
            <h3 className="font-semibold">Optimized API (500ms updates)</h3>
            <p>{optimizedConnected ? '✅ Connected' : '❌ Disconnected'}</p>
          </div>
          <div className={`p-4 rounded-lg ${liveConnected ? 'bg-green-600' : 'bg-red-600'}`}>
            <h3 className="font-semibold">Live Stream (Real-time)</h3>
            <p>{liveConnected ? '✅ Connected' : '❌ Disconnected'}</p>
          </div>
        </div>

        {/* Price Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Optimized Prices */}
          <div className="bg-gray-800 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-4">Optimized Prices (500ms)</h3>
            {Object.entries(optimizedPrices).map(([symbol, price]) => (
              <div key={symbol} className="flex justify-between items-center py-2 border-b border-gray-700">
                <span className="font-semibold">{symbol}</span>
                <span className="font-mono text-green-400">${price.toFixed(4)}</span>
              </div>
            ))}
          </div>

          {/* Live Prices */}
          <div className="bg-gray-800 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-4">Live Stream Prices</h3>
            {Object.entries(livePrices).map(([symbol, price]) => (
              <div key={symbol} className="flex justify-between items-center py-2 border-b border-gray-700">
                <span className="font-semibold">{symbol}</span>
                <span className="font-mono text-blue-400">${price.toFixed(4)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Performance Info */}
        <div className="mt-8 bg-blue-600 p-4 rounded-lg">
          <h3 className="text-lg font-semibold mb-2">⚡ Twelve Data Optimizations</h3>
          <ul className="text-sm space-y-1">
            <li>• 1-second price caching to reduce API calls</li>
            <li>• 500ms update intervals (like Arabic Investing.com)</li>
            <li>• Optimized headers and timeouts</li>
            <li>• Real-time WebSocket with compression disabled</li>
            <li>• Cache hit rate monitoring</li>
            <li>• Parallel price fetching for multiple symbols</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default PriceComparisonDemo;
