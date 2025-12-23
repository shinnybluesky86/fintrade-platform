import React from 'react';
import { useUltraFastPrices, UltraFastGoldPrice } from '@/hooks/useUltraFastPrices';

// Example component showing ultra-fast pricing like Arabic Investing.com
export function UltraFastPricingDemo() {
  const { prices, isConnected, lastUpdate } = useUltraFastPrices(['EURUSD', 'GBPUSD', 'XAUUSD'], 1000);

  return (
    <div className="p-6 bg-gray-900 text-white min-h-screen">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-center">
          🚀 Ultra-Fast Pricing (Like Arabic Investing.com)
        </h1>
        
        {/* Connection Status */}
        <div className={`p-4 rounded-lg mb-6 ${isConnected ? 'bg-green-600' : 'bg-red-600'}`}>
          <div className="flex items-center justify-between">
            <span className="font-semibold">
              {isConnected ? '✅ Connected to Ultra-Fast Feed' : '❌ Disconnected'}
            </span>
            <span className="text-sm opacity-90">
              Last Update: {(() => {
                const d = new Date(lastUpdate);
                const hours = String(d.getUTCHours()).padStart(2, "0");
                const minutes = String(d.getUTCMinutes()).padStart(2, "0");
                const seconds = String(d.getUTCSeconds()).padStart(2, "0");
                return `${hours}:${minutes}:${seconds} UTC`;
              })()}
            </span>
          </div>
        </div>

        {/* Gold Price (Special Component) */}
        <div className="mb-8">
          <UltraFastGoldPrice />
        </div>

        {/* Currency Pairs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {Object.entries(prices).map(([symbol, price]) => (
            <div key={symbol} className="bg-gray-800 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">{symbol}</h3>
                  <p className="text-sm text-gray-400">Ultra-fast pricing</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold font-mono text-green-400">
                    ${price.toFixed(4)}
                  </div>
                  <div className="text-xs text-gray-500">
                    Live updates every 1s
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Performance Info */}
        <div className="bg-blue-600 p-4 rounded-lg">
          <h3 className="text-lg font-semibold mb-2">⚡ Performance Optimizations</h3>
          <ul className="text-sm space-y-1">
            <li>• WebSocket compression disabled for maximum speed</li>
            <li>• Faster connection timeout (5s instead of default)</li>
            <li>• Multiple data sources with priority fallback</li>
            <li>• 1-second update intervals (like Arabic Investing.com)</li>
            <li>• Parallel API calls for redundancy</li>
          </ul>
        </div>

        {/* Usage Instructions */}
        <div className="mt-8 bg-gray-800 p-4 rounded-lg">
          <h3 className="text-lg font-semibold mb-2">📖 How to Use</h3>
          <div className="text-sm space-y-2">
            <p><strong>1. Ultra-Fast Prices Hook:</strong></p>
            <code className="block bg-gray-700 p-2 rounded text-green-400">
              const {'{prices, isConnected}'} = useUltraFastPrices(['EURUSD', 'XAUUSD'], 1000);
            </code>
            
            <p><strong>2. Real-time WebSocket:</strong></p>
            <code className="block bg-gray-700 p-2 rounded text-green-400">
              const {'{prices}'} = useRealtimePrices(['EURUSD', 'GBPUSD']);
            </code>
            
            <p><strong>3. Fast Price Display Component:</strong></p>
            <code className="block bg-gray-700 p-2 rounded text-green-400">
              {'<FastPriceDisplay symbol="EURUSD" showTimestamp />'}
            </code>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UltraFastPricingDemo;
