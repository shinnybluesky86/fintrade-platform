import { io, type Socket } from 'socket.io-client';

const API_URL = (import.meta as any).env?.VITE_API_URL ||
  ((import.meta as any).env?.DEV ? 'http://localhost:5000' : 'https://daimondrock-ai.com');

/**
 * Price Socket Service
 * Manages Socket.IO connection for real-time price updates
 */
class PriceSocketService {
  private socket: Socket | null = null;
  private isConnected = false;
  private priceUpdateCallbacks = new Set<(update: { symbol: string; price: number; timestamp: number }) => void>();
  private subscribedSymbols: string[] = [];
  private subscribedCategory: string | null = null;
  private isInitialized = false;
  private isConnecting = false;

  /**
   * Initialize Socket.IO connection with category name
   * Backend will fetch all symbols for this category from database
   */
  async initialize(category: string): Promise<Record<string, number>> {
    const categoryChanged = this.subscribedCategory !== category;

    this.subscribedCategory = category;
    this.isInitialized = true;

    // Only connect if not already connected or connecting
    if (!this.socket || (!this.socket.connected && !this.isConnecting)) {
      this.connect();
    } else if (this.socket && this.socket.connected && categoryChanged) {
      // If already connected but category changed, just update subscription
      this.socket.emit('subscribe', category);
    }

    // Return empty object - prices will come via Socket.IO
    return {};
  }

  /**
   * Connect to Socket.IO server
   */
  private connect(): void {
    // Prevent multiple simultaneous connection attempts
    if (this.isConnecting) {
      return;
    }

    // If already connected, don't reconnect - just update subscription
    if (this.socket && this.socket.connected) {
      if (this.subscribedSymbols.length > 0) {
        this.socket.emit('subscribe', this.subscribedSymbols);
      }
      return;
    }

    // Clean up existing socket only if it's in a stable disconnected state
    // NEVER disconnect a connected socket - just update subscription instead
    // NEVER disconnect a socket that's connecting - wait for it
    if (this.socket) {
      if (this.socket.connected) {
        // Already connected - don't disconnect! Just update subscription
        // This prevents unnecessary reconnections when initialize() is called multiple times
        if (this.subscribedSymbols.length > 0) {
          this.socket.emit('subscribe', this.subscribedSymbols);
        }
        this.isConnecting = false; // Reset flag in case it was set
        return; // Exit - connection already exists
      } else {
        // Not connected: could be connecting or disconnected
        // Check if it's explicitly disconnected (stable state)
        const isDisconnected = (this.socket as any).disconnected === true;
        if (isDisconnected) {
          // Explicitly disconnected: safe to clean up
          this.socket.removeAllListeners();
          this.socket = null;
        } else {
          // Likely connecting: don't interrupt, just return
          // The existing connection attempt will complete and handle subscription
          if (import.meta.env.DEV) {
            console.log('⏳ Socket connection in progress, waiting...');
          }
          return;
        }
      }
    }

    this.isConnecting = true;

    this.socket = io(API_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: Number.POSITIVE_INFINITY,
      timeout: 20000,
      forceNew: false,
      withCredentials: false, // Match backend CORS_CREDENTIALS=false
      path: '/socket.io/', // Explicit path for Socket.IO
    });

    this.socket.on('connect', () => {
      this.isConnected = true;
      this.isConnecting = false;

      // Subscribe to current category (always use latest, not captured value)
      if (this.subscribedCategory) {
        this.socket?.emit('subscribe', this.subscribedCategory);
      } else {
        console.warn('⚠️ [FE Socket.IO] Connected but no category to subscribe to');
      }
    });

    this.socket.on('disconnect', (reason) => {
      this.isConnected = false;
      this.isConnecting = false;
      if (import.meta.env.DEV) {
        console.warn('⚠️ Socket.IO disconnected:', {
          reason,
          socketId: this.socket?.id,
          wasConnected: this.isConnected,
          url: API_URL,
        });
        // Common reasons:
        // - "io server disconnect" = server closed connection
        // - "io client disconnect" = client called disconnect()
        // - "ping timeout" = no response to ping (network/server issue)
        // - "transport close" = transport layer closed (network issue)
        // - "transport error" = transport error (network issue)
      }
    });

    this.socket.on('connect_error', (error: Error & { type?: string; description?: string }) => {
      this.isConnected = false;
      this.isConnecting = false;
      console.error('❌ Socket.IO connection error:', {
        message: error.message,
        type: error.type || 'unknown',
        description: error.description || error.message,
        url: API_URL,
      });
    });

    this.socket.on('reconnect', () => {
      this.isConnected = true;
      this.isConnecting = false;
      // Resubscribe to current category after reconnection
      if (this.subscribedCategory) {
        this.socket?.emit('subscribe', this.subscribedCategory);
      }
    });

    this.socket.on('reconnect_failed', () => {
      console.error('❌ Socket.IO reconnection failed - max attempts reached');
    });

    // Listen for price updates
    this.socket.on('price_update', (update: { symbol: string; price: number; timestamp: number }) => {
      // Notify all callbacks
      const callbackCount = this.priceUpdateCallbacks.size;
      if (callbackCount === 0) {
        return;
      }

      this.priceUpdateCallbacks.forEach(callback => {
        try {
          callback(update);
        } catch (error) {
          console.error('❌ [FE Socket.IO] Error in price update callback:', error);
        }
      });
    });
  }

  /**
   * Subscribe to price updates
   */
  onPriceUpdate(callback: (update: { symbol: string; price: number; timestamp: number }) => void): () => void {
    this.priceUpdateCallbacks.add(callback);

    return () => {
      this.priceUpdateCallbacks.delete(callback);
    };
  }

  /**
   * Update subscribed category
   */
  updateCategory(category: string): void {
    const categoryChanged = this.subscribedCategory !== category;
    this.subscribedCategory = category;

    if (this.socket && this.isConnected && categoryChanged) {
      this.socket.emit('subscribe', category);
    } else if (this.socket && !this.isConnected && !this.isConnecting) {
      // If socket exists but not connected, try to connect
      this.connect();
    }
  }

  /**
   * Update subscribed symbols (legacy method for backward compatibility)
   */
  updateSymbols(symbols: string[]): void {
    // This method is kept for backward compatibility but should not be used
    // Use updateCategory() instead
    console.warn('⚠️ updateSymbols() is deprecated. Use updateCategory() instead.');
  }

  /**
   * Disconnect
   * WARNING: Only call this when you want to completely tear down the connection
   * This will disconnect from the server and clear all subscriptions
   */
  disconnect(): void {
    if (this.socket) {
      // Only emit unsubscribe if connected (prevents errors)
      if (this.socket.connected) {
        this.socket.emit('unsubscribe');
      }
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.isConnecting = false;
      this.priceUpdateCallbacks.clear();
      this.isInitialized = false;
      this.subscribedSymbols = [];
      this.subscribedCategory = null;
    }
  }

  /**
   * Get connection status
   */
  getConnectionStatus(): boolean {
    return this.isConnected;
  }
}

// Singleton instance
export const priceSocketService = new PriceSocketService();

