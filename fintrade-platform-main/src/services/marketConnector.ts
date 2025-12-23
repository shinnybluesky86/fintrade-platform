import {
  connectMarketStream,
  type UnifiedMarketData,
  type PriceUpdate,
  type IntervalKey,
} from "./api";
import { getMarketCategory, MarketCategory, isMarketClosed } from "../utils/marketHours";
import { priceSocketService } from "./priceSocket";

type PriceCallback = (prices: Record<string, number>) => void;
type TickCallback = (update: {
  symbol: string;
  price: number;
  timestamp: number;
}) => void;

class MarketConnector {
  private static instance: MarketConnector;
  private prices: Record<string, number> = {};
  private lastFridayPrices: Record<string, number> = {}; // Store last Friday prices for non-crypto symbols
  private priceSubscribers = new Set<PriceCallback>();
  private tickSubscribers = new Map<string, Set<TickCallback>>();
  private currentStream: (() => void) | null = null;
  private currentSymbol = "";
  private currentSymbols: string[] = [];
  private currentCategory: string | null = null;
  private priceUpdateHandlerSet = false;

  static getInstance(): MarketConnector {
    if (!MarketConnector.instance) {
      MarketConnector.instance = new MarketConnector();
    }
    return MarketConnector.instance;
  }

  async setActiveSymbol(
    symbol: string,
    category: string | null = null
  ): Promise<void> {
    // Check if anything actually changed
    if (
      this.currentSymbol === symbol &&
      this.currentCategory === category
    ) {
      return;
    }

    this.currentSymbol = symbol;
    this.currentCategory = category;

    // Close previous stream
    if (this.currentStream) {
      this.currentStream();
      this.currentStream = null;
    }

    // Initialize Socket.IO connection for real-time price updates with category
    if (category) {
      try {
        await priceSocketService.initialize(category);
        // Subscribe to Socket.IO price updates (only set up once)
        if (!this.priceUpdateHandlerSet) {
          priceSocketService.onPriceUpdate((update) => {
            if (update.price > 0 && update.symbol) {
              const category = getMarketCategory(update.symbol);
              const isClosed = isMarketClosed(update.symbol);
              
              // For crypto: always update prices (24/7)
              if (category === MarketCategory.CRYPTO) {
                this.prices = { ...this.prices, [update.symbol]: update.price };
                this.notifyPriceSubscribers();
                this.notifyTickSubscribers(
                  update.symbol,
                  update.price,
                  update.timestamp
                );
                return;
              }
              
              // For non-crypto on weekends: freeze prices (use last Friday's price)
              if (isClosed) {
                // Use stored last Friday price if available, otherwise keep current price
                if (this.lastFridayPrices[update.symbol] !== undefined) {
                  this.prices = { ...this.prices, [update.symbol]: this.lastFridayPrices[update.symbol] };
                } else if (this.prices[update.symbol] === undefined) {
                  // If we don't have a price yet, use the incoming price as the last Friday price
                  this.lastFridayPrices[update.symbol] = update.price;
                  this.prices = { ...this.prices, [update.symbol]: update.price };
                }
                // Don't notify subscribers on weekends for non-crypto (prices are frozen)
                return;
              }
              
              // For non-crypto on weekdays (Monday-Friday): update prices normally
              // Store the price as the last Friday price (will be used on weekends)
              this.lastFridayPrices[update.symbol] = update.price;
              this.prices = { ...this.prices, [update.symbol]: update.price };

              // Notify subscribers with updated prices
              this.notifyPriceSubscribers();
              this.notifyTickSubscribers(
                update.symbol,
                update.price,
                update.timestamp
              );
            }
          });
          this.priceUpdateHandlerSet = true;
        } else {
          // Already initialized - just update category subscription
          priceSocketService.updateCategory(category);
        }
      } catch (error) {
        if (import.meta.env.DEV) {
          console.error("marketConnector: Failed to initialize Socket.IO:", error);
        }
      }
    }
  }

  subscribeToPrices(callback: PriceCallback): () => void {
    this.priceSubscribers.add(callback);
    callback({ ...this.prices }); // Immediate update with current prices

    return () => {
      this.priceSubscribers.delete(callback);
    };
  }

  subscribeToTicks(symbol: string, callback: TickCallback): () => void {
    let symbolSubscribers = this.tickSubscribers.get(symbol);
    if (!symbolSubscribers) {
      symbolSubscribers = new Set();
      this.tickSubscribers.set(symbol, symbolSubscribers);
    }

    symbolSubscribers.add(callback);

    return () => {
      const subscribers = this.tickSubscribers.get(symbol);
      if (subscribers) {
        subscribers.delete(callback);
        if (subscribers.size === 0) {
          this.tickSubscribers.delete(symbol);
        }
      }
    };
  }

  getCurrentPrices(): Record<string, number> {
    // On weekends, ensure non-crypto symbols use last Friday prices
    const result: Record<string, number> = { ...this.prices };
    
    // Check each price and use last Friday price for closed markets
    Object.keys(result).forEach(symbol => {
      if (isMarketClosed(symbol) && this.lastFridayPrices[symbol] !== undefined) {
        result[symbol] = this.lastFridayPrices[symbol];
      }
    });
    
    return result;
  }

  private updatePricesFromMarketData(marketData: UnifiedMarketData): void {
    // Merge new prices without clearing existing ones
    if (marketData.priceList && Array.isArray(marketData.priceList)) {
      marketData.priceList.forEach((item) => {
        if (item?.symbol && item.price > 0) {
          const category = getMarketCategory(item.symbol);
          const isClosed = isMarketClosed(item.symbol);
          
          // For crypto: always update
          if (category === MarketCategory.CRYPTO) {
            this.prices[item.symbol] = item.price;
            return;
          }
          
          // For non-crypto on weekends: use last Friday price
          if (isClosed) {
            if (this.lastFridayPrices[item.symbol] !== undefined) {
              this.prices[item.symbol] = this.lastFridayPrices[item.symbol];
            } else {
              // Store as last Friday price if we don't have one yet
              this.lastFridayPrices[item.symbol] = item.price;
              this.prices[item.symbol] = item.price;
            }
            return;
          }
          
          // For non-crypto on weekdays: update normally and store as last Friday price
          this.lastFridayPrices[item.symbol] = item.price;
          this.prices[item.symbol] = item.price;
        }
      });
    }
  }

  private notifyPriceSubscribers(): void {
    const currentPrices = this.prices;

    this.priceSubscribers.forEach((callback) => {
      try {
        callback(currentPrices);
      } catch (error) {
        if (import.meta.env.DEV) {
          console.error("Error in price subscriber callback:", error);
        }
      }
    });
  }

  private notifyTickSubscribers(
    symbol: string,
    price: number,
    timestamp: number
  ): void {
    const subscribers = this.tickSubscribers.get(symbol);
    if (subscribers) {
      subscribers.forEach((callback) => {
        callback({ symbol, price, timestamp });
      });
    }
  }

  disconnect(): void {
    if (this.currentStream) {
      this.currentStream();
      this.currentStream = null;
    }

    priceSocketService.disconnect();
    this.currentSymbol = "";
    this.currentSymbols = [];
    this.currentCategory = null;
    this.prices = {};
    this.lastFridayPrices = {}; // Clear last Friday prices on disconnect
    this.priceUpdateHandlerSet = false;
  }
}

export const marketConnector = MarketConnector.getInstance();
