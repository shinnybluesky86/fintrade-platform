import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

// ========== OPTIMIZED PRICE HOOKS ==========

// Ultra-fast price updates like Arabic Investing.com
export function useUltraFastPrices(symbols: string[], updateInterval = 1000) {
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [lastUpdate, setLastUpdate] = useState<number>(0);
  const [isConnected, setIsConnected] = useState(false);

  // Fast price fetching function
  const fetchPrices = useCallback(async () => {
    try {
      const response = await axios.get(`https://daimondrock-ai.com/api/market/fast-prices`, {
        params: { symbols: symbols.join(',') },
        timeout: 2000 // Fast timeout
      });
      
      if (response.data.prices) {
        setPrices(response.data.prices);
        setLastUpdate(response.data.timestamp);
        setIsConnected(true);
      }
    } catch (error) {
      console.error('Fast price fetch error:', error);
      setIsConnected(false);
    }
  }, [symbols]);

  // Initial fetch
  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  // Ultra-fast polling (like Arabic Investing.com)
  useEffect(() => {
    const interval = setInterval(fetchPrices, updateInterval);
    return () => clearInterval(interval);
  }, [fetchPrices, updateInterval]);

  return { prices, lastUpdate, isConnected, refetch: fetchPrices };
}

// WebSocket-based real-time prices
export function useRealtimePrices(symbols: string[]) {
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!symbols.length) return;

    // Connect to optimized SSE stream
    const params = new URLSearchParams({
      symbol: symbols[0],
      symbols: symbols.join(','),
      interval: '1', // 1-minute intervals for faster updates
      limit: '100',
      stream: '1'
    });

    const eventSource = new EventSource(`https://daimondrock-ai.com/api/market/data?${params}`);
    
    eventSource.onopen = () => {
      console.log('🚀 Connected to ultra-fast price stream');
      setIsConnected(true);
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.type === 'bootstrap' && data.data?.priceList) {
          // Initial price data
          const initialPrices: Record<string, number> = {};
          data.data.priceList.forEach((item: any) => {
            initialPrices[item.symbol] = item.price;
          });
          setPrices(initialPrices);
        } else if (data.type === 'price_update') {
          // Real-time price updates
          setPrices(prev => ({
            ...prev,
            [data.symbol]: data.price
          }));
        }
      } catch (error) {
        console.error('Price update error:', error);
      }
    };

    eventSource.onerror = (error) => {
      console.error('Price stream error:', error);
      setIsConnected(false);
    };

    return () => {
      eventSource.close();
      setIsConnected(false);
    };
  }, [symbols]);

  return { prices, isConnected };
}

// ========== OPTIMIZED MARKET CONNECTOR ==========

class UltraFastMarketConnector {
  private static instance: UltraFastMarketConnector;
  private prices: Record<string, number> = {};
  private subscribers: Set<(prices: Record<string, number>) => void> = new Set();
  private eventSource: EventSource | null = null;
  private isConnected = false;

  static getInstance(): UltraFastMarketConnector {
    if (!UltraFastMarketConnector.instance) {
      UltraFastMarketConnector.instance = new UltraFastMarketConnector();
    }
    return UltraFastMarketConnector.instance;
  }

  async setActiveSymbol(symbol: string, symbolsForPrices: string[] = []): Promise<void> {
    // Close existing connection
    if (this.eventSource) {
      this.eventSource.close();
    }

    // Connect to ultra-fast stream
    const params = new URLSearchParams({
      symbol,
      symbols: symbolsForPrices.join(','),
      interval: '1', // Fastest interval
      limit: '100',
      stream: '1'
    });

    this.eventSource = new EventSource(`https://daimondrock-ai.com/api/market/data?${params}`);
    
    this.eventSource.onopen = () => {
      console.log('🚀 Ultra-fast market connector connected');
      this.isConnected = true;
    };

    this.eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.type === 'bootstrap' && data.data?.priceList) {
          // Initial prices
          this.prices = {};
          data.data.priceList.forEach((item: any) => {
            this.prices[item.symbol] = item.price;
          });
          this.notifySubscribers();
        } else if (data.type === 'price_update') {
          // Real-time updates
          this.prices[data.symbol] = data.price;
          this.notifySubscribers();
        }
      } catch (error) {
        console.error('Market connector error:', error);
      }
    };

    this.eventSource.onerror = () => {
      this.isConnected = false;
    };
  }

  private notifySubscribers(): void {
    this.subscribers.forEach(callback => callback(this.prices));
  }

  subscribeToPrices(callback: (prices: Record<string, number>) => void): () => void {
    this.subscribers.add(callback);
    
    // Immediately send current prices
    callback(this.prices);
    
    // Return unsubscribe function
    return () => {
      this.subscribers.delete(callback);
    };
  }

  getCurrentPrices(): Record<string, number> {
    return { ...this.prices };
  }

  isStreamConnected(): boolean {
    return this.isConnected;
  }

  disconnect(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.isConnected = false;
  }
}

// Export singleton instance
export const ultraFastMarketConnector = UltraFastMarketConnector.getInstance();

// ========== OPTIMIZED PRICE DISPLAY COMPONENT ==========

interface FastPriceDisplayProps {
  symbol: string;
  className?: string;
  showTimestamp?: boolean;
}

export function FastPriceDisplay({ symbol, className = '', showTimestamp = false }: FastPriceDisplayProps) {
  const { prices, lastUpdate, isConnected } = useUltraFastPrices([symbol], 500); // 500ms updates
  const price = prices[symbol] || 0;

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className={`font-mono ${isConnected ? 'text-green-500' : 'text-red-500'}`}>
        {price.toFixed(2)}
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
      <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
    </div>
  );
}

// ========== OPTIMIZED GOLD PRICE COMPONENT ==========

export function UltraFastGoldPrice() {
  const { prices, isConnected } = useRealtimePrices(['XAUUSD', 'GOLD']);
  const goldPrice = prices['XAUUSD'] || prices['GOLD'] || 0;

  return (
    <div className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-white p-4 rounded-lg">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold">Gold (XAU/USD)</h3>
          <p className="text-sm opacity-90">Ultra-fast pricing like Arabic Investing.com</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold font-mono">
            ${goldPrice.toFixed(2)}
          </div>
          <div className={`text-sm ${isConnected ? 'text-green-200' : 'text-red-200'}`}>
            {isConnected ? 'Live' : 'Disconnected'}
          </div>
        </div>
      </div>
    </div>
  );
}

// ========== USAGE EXAMPLES ==========

/*
// Example 1: Ultra-fast price updates
function TradingDashboard() {
  const { prices, isConnected } = useUltraFastPrices(['EURUSD', 'GBPUSD', 'XAUUSD'], 1000);
  
  return (
    <div>
      <h2>Ultra-Fast Prices (1s updates)</h2>
      {Object.entries(prices).map(([symbol, price]) => (
        <div key={symbol}>
          {symbol}: ${price.toFixed(4)}
        </div>
      ))}
      <div>Status: {isConnected ? 'Connected' : 'Disconnected'}</div>
    </div>
  );
}

// Example 2: Real-time WebSocket prices
function LiveTradingView() {
  const { prices } = useRealtimePrices(['EURUSD', 'GBPUSD']);
  
  return (
    <div>
      {Object.entries(prices).map(([symbol, price]) => (
        <FastPriceDisplay key={symbol} symbol={symbol} showTimestamp />
      ))}
    </div>
  );
}

// Example 3: Market connector usage
function AdvancedTrading() {
  useEffect(() => {
    const unsubscribe = ultraFastMarketConnector.subscribeToPrices((prices) => {
      console.log('New prices:', prices);
    });
    
    ultraFastMarketConnector.setActiveSymbol('EURUSD', ['EURUSD', 'GBPUSD', 'XAUUSD']);
    
    return unsubscribe;
  }, []);
  
  return <div>Trading interface with ultra-fast prices</div>;
}
*/
