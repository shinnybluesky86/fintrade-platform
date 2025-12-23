import WebSocket from 'ws';
import type { Server as SocketIOServer } from 'socket.io';
import { CONFIG } from '../config/keys';
import { translateSymbol } from './dataProxy';
// Note: Symbol model no longer used - symbols come from static config

const TWELVE_DATA_WS_URL = 'wss://ws.twelvedata.com/v1/quotes/price';

interface PriceUpdate {
  symbol: string;
  price: number;
  timestamp: number;
}

/**
 * Price WebSocket Service
 * Manages:
 * 1. TwelveData WebSocket connection (receives price updates)
 * 2. Socket.IO server (sends price updates to frontend clients)
 * 3. Broadcasting updates to all connected users
 */
// ═══════════════════════════════════════════════════════════════════════════════
// TICK FREQUENCY MEASUREMENT - Raw provider rate tracking
// ═══════════════════════════════════════════════════════════════════════════════
interface TickMetrics {
  symbol: string;
  category: string; // forex, crypto, commodities, stocks
  totalTicks: number;
  lastTickTime: number;
  intervals: number[]; // last 100 intervals for averaging
  avgIntervalMs: number;
  minIntervalMs: number;
  maxIntervalMs: number;
  firstTickTime: number;
}

// Global tick metrics store
const tickMetricsStore = new Map<string, TickMetrics>();
const METRICS_LOG_INTERVAL = 10000; // Log metrics every 10 seconds
const lastMetricsLogTime = Date.now();
const diagnosticMode = true; // Enable verbose tick logging

// Category detection helper
function detectCategory(symbol: string): string {
  const s = symbol.toUpperCase();
  if (s.includes('BTC') || s.includes('ETH') || s.includes('XRP') || s.includes('SOL') ||
    s.includes('ADA') || s.includes('DOGE') || s.includes('LTC') || s.includes('USDT')) {
    return 'crypto';
  }
  if (s.includes('XAU') || s.includes('XAG') || s.includes('XPT') || s.includes('XBR') ||
    s.includes('WTI') || s.includes('BRENT') || s.includes('NG')) {
    return 'commodities';
  }
  if (s.match(/^[A-Z]{3}\/[A-Z]{3}$/) && !s.includes('BTC') && !s.includes('ETH')) {
    return 'forex';
  }
  return 'stocks';
}

class PriceWebSocketService {
  private twelveDataWS: WebSocket | null = null;
  private io: SocketIOServer | null = null;
  private subscribedSymbols = new Set<string>(); // TwelveData format symbols
  private symbolMapping = new Map<string, string>(); // TwelveData symbol -> Original symbol
  private connectedClients = new Map<string, Set<string>>(); // clientId -> Set of original symbols
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 5000;
  private isConnecting = false;

  // Tick measurement
  private wsConnectTime = 0;
  private totalMessagesReceived = 0;

  /**
   * Initialize the service with Socket.IO server
   */
  initialize(io: SocketIOServer): void {
    this.io = io;

    // Set up Socket.IO connection handlers
    io.on('connection', (socket) => {
      const clientId = socket.id;

      // Handle client subscription to category
      socket.on('subscribe', async (categoryOrSymbols: string | string[]) => {
        // Support both category name (string) and symbols array (for backward compatibility)
        let categoryName: string | undefined;
        let symbols: string[] = [];

        if (typeof categoryOrSymbols === 'string') {
          // New format: category name
          categoryName = categoryOrSymbols;

          try {
            // Fetch symbols from static configuration (NO DATABASE)
            const { getSymbolsForCategory } = await import("../config/symbols");
            symbols = getSymbolsForCategory(categoryName);
          } catch (error) {
            console.error(`❌ [Socket.IO] Error fetching symbols for category "${categoryName}":`, error);
            return;
          }
        } else if (Array.isArray(categoryOrSymbols)) {
          // Backward compatibility: symbols array
          symbols = categoryOrSymbols;
        } else {
          console.warn(`⚠️ Invalid subscription data from ${clientId}:`, categoryOrSymbols);
          return;
        }

        if (symbols.length === 0) {
          console.warn(`⚠️ No symbols found for category "${categoryName}" from ${clientId}`);
          return;
        }

        // Store client's subscribed symbols (original format)
        this.connectedClients.set(clientId, new Set(symbols));

        // Track if we have new symbols to subscribe to
        let hasNewSymbols = false;

        // Add symbols to global subscription set and maintain mapping
        symbols.forEach(originalSymbol => {
          const tdSymbol = translateSymbol(originalSymbol);
          if (!tdSymbol.startsWith('I:')) { // Skip indices
            // Check if this is a new symbol
            const isNewSymbol = !this.subscribedSymbols.has(tdSymbol);
            if (isNewSymbol) {
              hasNewSymbols = true;
              // Log new symbol being added (especially commodities)
            }
            this.subscribedSymbols.add(tdSymbol);
            // Store mapping: TwelveData format -> Original format
            this.symbolMapping.set(tdSymbol, originalSymbol);
          }
        });

        // Connect to TwelveData if not connected
        this.connectToTwelveData();

        // Subscribe to all symbols if already connected
        // If not connected, subscription will happen automatically when connection opens
        if (this.twelveDataWS && this.twelveDataWS.readyState === WebSocket.OPEN && hasNewSymbols) {
          // Subscribe to all symbols (TwelveData handles duplicate subscriptions gracefully)
          this.subscribeToSymbols(Array.from(this.subscribedSymbols));
        }
      });

      // Handle client unsubscription
      socket.on('unsubscribe', () => {
        this.connectedClients.delete(clientId);

        // If no clients, close TwelveData connection
        if (this.connectedClients.size === 0) {
          this.disconnectFromTwelveData();
        }
      });

      // Handle client disconnect
      socket.on('disconnect', () => {
        this.connectedClients.delete(clientId);

        // If no clients, close TwelveData connection
        if (this.connectedClients.size === 0) {
          this.disconnectFromTwelveData();
        }
      });
    });
  }

  /**
   * Connect to TwelveData WebSocket
   */
  private connectToTwelveData(): void {
    if (!CONFIG.twelveKey) {
      console.warn('⚠️ Twelve Data API key not configured - WebSocket disabled');
      return;
    }

    if (this.twelveDataWS && this.twelveDataWS.readyState === WebSocket.OPEN) {
      return; // Already connected
    }

    if (this.isConnecting) {
      return; // Already connecting
    }

    if (this.subscribedSymbols.size === 0) {
      return; // No symbols to subscribe to
    }

    this.isConnecting = true;
    const url = `${TWELVE_DATA_WS_URL}?apikey=${CONFIG.twelveKey}`;

    try {
      this.twelveDataWS = new WebSocket(url, {
        handshakeTimeout: 5000,
        perMessageDeflate: false,
      });

      this.twelveDataWS.on('open', () => {
        this.wsConnectTime = Date.now();
        this.reconnectAttempts = 0;
        this.isConnecting = false;

        // Subscribe to all symbols
        if (this.subscribedSymbols.size > 0) {
          this.subscribeToSymbols(Array.from(this.subscribedSymbols));
        }
      });

      this.twelveDataWS.on('message', (data: Buffer) => {
        const receiveTimestamp = Date.now(); // Capture IMMEDIATELY on receipt
        this.totalMessagesReceived++;

        try {
          const rawMessage = data.toString();
          let message: any;

          // Parse JSON message
          try {
            message = JSON.parse(rawMessage);
          } catch (parseError) {
            console.warn('⚠️ Failed to parse WebSocket message as JSON:', rawMessage.substring(0, 100));
            return;
          }


          // Handle array of messages (TwelveData may send multiple updates in one message)
          const messages = Array.isArray(message) ? message : [message];

          // Process each message
          messages.forEach((msg: any, index: number) => {

            // Handle TwelveData status/control messages
            if (msg.status) {
              // Log error responses - don't silently skip them!
              if (msg.status === 'error') {
                console.error(`❌ [TwelveData WS] Subscription error:`, JSON.stringify(msg));
                // This could indicate invalid parameters, rate limiting, or unsupported symbols
              }
              return; // Status messages don't contain price data
            }

            // Skip heartbeat events
            if (msg.event === 'heartbeat' || msg.event === 'status') {
              return;
            }

            // Handle different message types from Twelve Data
            let symbol: string | undefined;
            let price: number | undefined;
            let timestamp: number | undefined;

            // Format 1: { event: 'price', symbol: 'AAPL', price: '150.25', timestamp: 1234567890 }
            if (msg.event === 'price' || msg.type === 'price') {
              symbol = msg.symbol;
              price = Number.parseFloat(msg.price || msg.value || msg.close || msg.last);
              timestamp = msg.timestamp || msg.time || Date.now();
            }
            // Format 2: { symbol: 'AAPL', price: '150.25', timestamp: 1234567890 }
            else if (msg.symbol && (msg.price || msg.value || msg.close || msg.last)) {
              symbol = msg.symbol;
              price = Number.parseFloat(msg.price || msg.value || msg.close || msg.last);
              timestamp = msg.timestamp || msg.time || Date.now();
            }
            // Format 3: { ticker: 'AAPL', price: '150.25' } (alternative format)
            else if (msg.ticker && (msg.price || msg.value || msg.close || msg.last)) {
              symbol = msg.ticker;
              price = Number.parseFloat(msg.price || msg.value || msg.close || msg.last);
              timestamp = msg.timestamp || msg.time || Date.now();
            }

            // Validate extracted data
            if (!symbol || !price || isNaN(price) || price <= 0) {
              return;
            }

            const tdSymbol = symbol; // Store TwelveData symbol format
            let originalSymbol = this.symbolMapping.get(symbol);

            // If exact match not found, try to find by base symbol (e.g., "RY" matches "RY:TSX")
            if (!originalSymbol) {
              const baseSymbol = symbol.split(':')[0];
              // Try to find original symbol that maps to this base symbol
              for (const [tdSym, origSym] of this.symbolMapping.entries()) {
                if (tdSym === baseSymbol || tdSym.split(':')[0] === baseSymbol) {
                  originalSymbol = origSym;
                  // Update mapping for future use
                  this.symbolMapping.set(symbol, origSym);
                  break;
                }
              }
            }

            // Use original symbol if found, otherwise use the symbol as-is
            const finalSymbol = originalSymbol || symbol;

            // ═══════════════════════════════════════════════════════════════
            // TICK FREQUENCY MEASUREMENT - Track each tick with precise timing
            // ═══════════════════════════════════════════════════════════════
            const category = detectCategory(finalSymbol);
            let metrics = tickMetricsStore.get(finalSymbol);

            if (!metrics) {
              metrics = {
                symbol: finalSymbol,
                category,
                totalTicks: 0,
                lastTickTime: 0,
                intervals: [],
                avgIntervalMs: 0,
                minIntervalMs: Number.POSITIVE_INFINITY,
                maxIntervalMs: 0,
                firstTickTime: receiveTimestamp,
              };
              tickMetricsStore.set(finalSymbol, metrics);
            }

            // Calculate interval since last tick
            const interval = metrics.lastTickTime > 0
              ? receiveTimestamp - metrics.lastTickTime
              : 0;

            metrics.totalTicks++;
            metrics.lastTickTime = receiveTimestamp;

            if (interval > 0) {
              // Keep last 100 intervals for rolling average
              metrics.intervals.push(interval);
              if (metrics.intervals.length > 100) {
                metrics.intervals.shift();
              }

              // Update stats
              metrics.avgIntervalMs = metrics.intervals.reduce((a, b) => a + b, 0) / metrics.intervals.length;
              metrics.minIntervalMs = Math.min(metrics.minIntervalMs, interval);
              metrics.maxIntervalMs = Math.max(metrics.maxIntervalMs, interval);
            }


            // Broadcast to all connected clients with original symbol
            this.broadcastPriceUpdate({
              symbol: finalSymbol,
              price,
              timestamp: timestamp || Date.now(),
            });
          });
        } catch (error) {
          console.error('❌ [TwelveData WS] Error processing WebSocket message:', error);
        }
      });

      this.twelveDataWS.on('error', (error) => {
        console.error('❌ Twelve Data WebSocket error:', error);
        this.isConnecting = false;
      });

      this.twelveDataWS.on('close', () => {
        console.warn('⚠️ Twelve Data WebSocket closed');
        this.twelveDataWS = null;
        this.isConnecting = false;

        // Attempt to reconnect if we have subscribers
        if (this.subscribedSymbols.size > 0 && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          setTimeout(() => this.connectToTwelveData(), this.reconnectDelay);
        }
      });
    } catch (error) {
      console.error('❌ Error creating TwelveData WebSocket connection:', error);
      this.isConnecting = false;
    }
  }

  /**
   * Subscribe to symbols on TwelveData WebSocket
   * Supports multiple symbols in comma-separated format as per TwelveData API
   */
  private subscribeToSymbols(symbols: string[]): void {
    if (!this.twelveDataWS || this.twelveDataWS.readyState !== WebSocket.OPEN) {
      return;
    }

    // Filter out indices (not supported by TwelveData)
    const tdSymbols = symbols.filter(s => !s.startsWith('I:'));

    if (tdSymbols.length === 0) {
      return;
    }

    try {
      // TwelveData WebSocket /quotes/price format: { action: 'subscribe', params: { symbols: 'AAPL,EUR/USD,BTC/USD' } }
      // NOTE: The 'interval' parameter is NOT supported by the /quotes/price endpoint
      // It only works with /quotes/time_series endpoint. Sending invalid params may cause
      // TwelveData to ignore or deprioritize subscriptions for non-crypto symbols.
      const subscribeMessage = {
        action: 'subscribe',
        params: {
          symbols: tdSymbols.join(','), // Comma-separated list of symbols
        },
      };

      this.twelveDataWS.send(JSON.stringify(subscribeMessage));
    } catch (error) {
      console.error('❌ Error subscribing to symbols:', error);
    }
  }

  /**
   * Broadcast price update to all connected clients
   * This ensures ALL connected users receive the price update
   */
  private broadcastPriceUpdate(update: PriceUpdate): void {
    if (!this.io) {
      console.warn('⚠️ [Socket.IO] Cannot broadcast: io server not initialized');
      return;
    }

    // Check if we have connected clients
    const clientCount = this.connectedClients.size;
    if (clientCount === 0) {
      if (Math.random() < 0.1) {
        console.warn('⚠️ [Socket.IO] No connected clients to broadcast to');
      }
      return;
    }

    // Broadcast to ALL connected clients (all users will receive this update)
    this.io.emit('price_update', update);
  }

  /**
   * Disconnect from TwelveData WebSocket
   */
  private disconnectFromTwelveData(): void {
    if (this.twelveDataWS) {
      this.twelveDataWS.close();
      this.twelveDataWS = null;
      this.subscribedSymbols.clear();
    }
  }

  /**
   * Get connection status
   */
  isConnected(): boolean {
    return this.twelveDataWS !== null && this.twelveDataWS.readyState === WebSocket.OPEN;
  }

  /**
   * Get number of connected clients
   */
  getClientCount(): number {
    return this.connectedClients.size;
  }

  /**
   * Public method to subscribe symbols directly (used by /prices endpoint)
   * This allows the prices router to automatically subscribe symbols to WebSocket
   */
  subscribeSymbols(symbols: string[]): void {
    if (!Array.isArray(symbols) || symbols.length === 0) {
      return;
    }

    // Track if we have new symbols to subscribe to
    let hasNewSymbols = false;

    // Add symbols to global subscription set and maintain mapping
    symbols.forEach(originalSymbol => {
      const tdSymbol = translateSymbol(originalSymbol);
      if (!tdSymbol.startsWith('I:')) { // Skip indices
        // Check if this is a new symbol
        if (!this.subscribedSymbols.has(tdSymbol)) {
          hasNewSymbols = true;
        }
        this.subscribedSymbols.add(tdSymbol);
        // Store mapping: TwelveData format -> Original format
        this.symbolMapping.set(tdSymbol, originalSymbol);
      }
    });

    // Connect to TwelveData if not connected
    this.connectToTwelveData();

    // Subscribe to all symbols if already connected
    // If not connected, subscription will happen automatically when connection opens
    if (this.twelveDataWS && this.twelveDataWS.readyState === WebSocket.OPEN && hasNewSymbols) {
      // Subscribe to all symbols (TwelveData handles duplicate subscriptions gracefully)
      this.subscribeToSymbols(Array.from(this.subscribedSymbols));
    }
  }

  /**
   * Get tick frequency metrics for diagnostics
   * Returns metrics per symbol with timing information
   */
  getTickMetrics(): {
    wsConnectTime: number;
    totalMessages: number;
    elapsed: number;
    messagesPerSecond: number;
    symbols: Array<{
      symbol: string;
      category: string;
      totalTicks: number;
      avgIntervalMs: number;
      minIntervalMs: number;
      maxIntervalMs: number;
      ticksPerSecond: number;
    }>;
  } {
    const now = Date.now();
    const elapsed = this.wsConnectTime > 0 ? (now - this.wsConnectTime) / 1000 : 0;

    const symbols = Array.from(tickMetricsStore.values()).map(m => ({
      symbol: m.symbol,
      category: m.category,
      totalTicks: m.totalTicks,
      avgIntervalMs: Math.round(m.avgIntervalMs),
      minIntervalMs: m.minIntervalMs === Number.POSITIVE_INFINITY ? 0 : m.minIntervalMs,
      maxIntervalMs: m.maxIntervalMs,
      ticksPerSecond: elapsed > 0 ? m.totalTicks / elapsed : 0,
    })).sort((a, b) => b.totalTicks - a.totalTicks);

    return {
      wsConnectTime: this.wsConnectTime,
      totalMessages: this.totalMessagesReceived,
      elapsed,
      messagesPerSecond: elapsed > 0 ? this.totalMessagesReceived / elapsed : 0,
      symbols,
    };
  }
}

// Singleton instance
export const priceWebSocketService = new PriceWebSocketService();

// Export tick metrics store for external diagnostics
export { tickMetricsStore };
