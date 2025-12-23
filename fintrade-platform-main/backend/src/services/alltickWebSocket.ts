import WebSocket from 'ws';
import type { Server as SocketIOServer } from 'socket.io';
import { CONFIG } from '../config/keys';
import { getSymbolsForCategory } from '../config/symbols';
import { toAllTickSymbol, fromAllTickSymbol } from './alltick.symbols';
import { setCachedPrice } from './dataProxy';

const ALLTICK_WS_HOSTS = ['wss://quote.alltick.co/ws', 'wss://quote.alltick.io/ws'];

interface PriceUpdate {
    symbol: string;
    price: number;
    timestamp: number;
}

interface AllTickSymbolData {
    code?: string;
    price?: string;          // From push data (cmd_id 22998)
    trade_price?: string;    // Alternative field name
    last_price?: string;     // Alternative field name
    tick_time?: string;      // From push data
    trade_tick_time?: string; // Alternative field name
    volume?: string;
    seq?: string;
}

interface AllTickMessage {
    ret?: number;
    msg?: string;
    cmd_id?: number;
    data?: {
        symbol_list?: AllTickSymbolData[];
        // Push data (cmd_id 22998) has tick data directly in data object
        code?: string;
        price?: string;
        tick_time?: string;
        volume?: string;
        seq?: string;
        turnover?: string;
        trade_direction?: number;
    };
    // For push data at root level (fallback)
    code?: string;
    price?: string;
    tick_time?: string;
    volume?: string;
    seq?: string;
}

class AllTickWebSocketService {
    private io: SocketIOServer | null = null;
    private connectedClients = new Map<string, Set<string>>();

    private forexWS: WebSocket | null = null;
    private isForexConnecting = false;

    private forexSymbols = new Set<string>();
    private symbolMapping = new Map<string, string>();
    private originalToAllTick = new Map<string, string>();

    // WebSocket host rotation index to handle different AllTick hosts
    private forexWsHostIndex = 0;

    // Minimal deduplication
    private lastForexPayload = '';

    private forexReconnectAttempts = 0;
    private maxReconnectAttempts = 5;
    private reconnectDelay = 3000;

    private forexHeartbeat: NodeJS.Timeout | null = null;
    private heartbeatInterval = 10000;

    initialize(io: SocketIOServer): void {
        this.io = io;

        io.on('connection', (socket) => {
            const clientId = socket.id;

            socket.on('subscribe', (categoryOrSymbols: string | string[]) => {
                let symbols: string[] = [];

                if (typeof categoryOrSymbols === 'string') {
                    symbols = getSymbolsForCategory(categoryOrSymbols);
                } else if (Array.isArray(categoryOrSymbols)) {
                    symbols = categoryOrSymbols;
                }

                if (symbols.length === 0) return;

                this.connectedClients.set(clientId, new Set(symbols));
                const category = this.inferCategory(symbols[0] || '');
                this.routeAndSubscribe(symbols, category || 'Forex');
            });

            socket.on('unsubscribe', () => {
                this.connectedClients.delete(clientId);
                this.cleanupIfNoClients();
            });

            socket.on('disconnect', () => {
                this.connectedClients.delete(clientId);
                this.cleanupIfNoClients();
            });
        });
    }

    private routeAndSubscribe(symbols: string[], category: string): void {
        const forexCommoditySymbols: string[] = [];
        const forexCategories = ['Forex', 'Commodities', 'Index', 'Indices'];

        for (const symbol of symbols) {
            if (forexCategories.includes(category)) {
                forexCommoditySymbols.push(symbol);
            } else {
                forexCommoditySymbols.push(symbol);
            }
        }

        if (forexCommoditySymbols.length > 0) {
            this.addForexSymbols(forexCommoditySymbols, category);
        }
    }

    private addForexSymbols(symbols: string[], category: string): void {
        let changed = false;
        for (const symbol of symbols) {
            const code = toAllTickSymbol(symbol);
            if (!code) continue;
            if (!this.forexSymbols.has(code)) {
                this.forexSymbols.add(code);
                this.symbolMapping.set(code, symbol);
                this.originalToAllTick.set(symbol, code);
                changed = true;
            }
        }
        if (changed || !this.forexWS || this.forexWS.readyState !== WebSocket.OPEN) {
            this.connectToForexWS();
        }
    }

    // Stock logic removed

    private connectToForexWS(): void {
        if (!CONFIG.alltickKey) return;

        if (this.forexWS && this.forexWS.readyState === WebSocket.OPEN) {
            this.sendForexSubscription();
            return;
        }

        if (this.isForexConnecting) return;
        this.isForexConnecting = true;

        try {
            const host = ALLTICK_WS_HOSTS[this.forexWsHostIndex % ALLTICK_WS_HOSTS.length];
            this.forexWS = new WebSocket(`${host}?token=${CONFIG.alltickKey}`);

            this.forexWS.on('open', () => {
                console.log(`✅ [AllTick] Forex WebSocket connected (${host})`);
                this.isForexConnecting = false;
                this.forexReconnectAttempts = 0;
                this.sendForexSubscription();
                this.startForexHeartbeat();
            });

            this.forexWS.on('message', (data: Buffer) => this.handleForexMessage(data));

            this.forexWS.on('error', (err: Error) => {
                console.error('❌ [AllTick] Forex WS Error:', err.message);
                this.isForexConnecting = false;
                // If the error mentions 404 try rotating the host
                if (String(err.message).includes('404') || String(err.message).toLowerCase().includes('not found')) {
                    console.warn('⚠️ AllTick WS returned 404 - rotating websocket host and retrying');
                    this.forexWsHostIndex = (this.forexWsHostIndex + 1) % ALLTICK_WS_HOSTS.length;
                    import('./alltick').then((m) => {
                        if (m && m.AllTickMetrics) m.AllTickMetrics.hostRotations++;
                    }).catch(() => {});
                    setTimeout(() => this.connectToForexWS(), 1000);
                }
            });

            this.forexWS.on('close', (code: number, reason: Buffer) => {
                const reasonStr = reason ? reason.toString() : '';
                console.warn(`⚠️ [AllTick] Forex WS closed (code=${code}) ${reasonStr}`);
                this.forexWS = null;
                this.isForexConnecting = false;
                this.stopForexHeartbeat();

                // If the server returned a 404-style close or abnormal close, rotate host once
                if (code === 1006 || reasonStr.includes('404') || reasonStr.toLowerCase().includes('not found')) {
                    this.forexWsHostIndex = (this.forexWsHostIndex + 1) % ALLTICK_WS_HOSTS.length;
                    console.warn('⚠️ Rotating AllTick WS host and retrying');
                }

                setTimeout(() => this.connectToForexWS(), 3000);
            });
        } catch (error) {
            this.isForexConnecting = false;
            // try rotating host next time
            this.forexWsHostIndex = (this.forexWsHostIndex + 1) % ALLTICK_WS_HOSTS.length;
            setTimeout(() => this.connectToForexWS(), 3000);
        }
    }

    private sendForexSubscription(): void {
        if (!this.forexWS || this.forexWS.readyState !== WebSocket.OPEN) return;
        if (this.forexSymbols.size === 0) return;

        const allSymbols = Array.from(this.forexSymbols).sort().slice(0, 80);
        const symbolList = allSymbols.map(code => ({ code }));

        const subscribeMsg = {
            cmd_id: 22002,
            seq_id: Math.floor(Date.now() / 1000), // Seconds
            trace: `forex_${Date.now()}`,
            data: { symbol_list: symbolList },
        };

        const payloadString = JSON.stringify(subscribeMsg.data);
        if (payloadString === this.lastForexPayload) {
            return;
        }

        this.forexWS.send(JSON.stringify(subscribeMsg));
        this.lastForexPayload = payloadString;
    }

    private handleForexMessage(data: Buffer): void {
        try {
            const rawData = data.toString();
            const message = JSON.parse(rawData) as AllTickMessage & { [key: string]: unknown };

            if (message.ret && message.ret >= 400) {
                console.error(`❌ [AllTick] API error: ${message.msg} (code: ${message.ret})`);
                return;
            }

            // Handle push data (cmd_id 22998) - tick data structure varies
            // Priority 1: symbol_list array (batch updates)
            if (message.data?.symbol_list && Array.isArray(message.data.symbol_list)) {
                for (const item of message.data.symbol_list) {
                    this.processTickUpdate(item);
                }
            }
            // Priority 2: tick data directly inside data object (cmd_id 22998 push format)
            else if (message.data?.code && message.data?.price) {
                this.processTickUpdate({
                    code: message.data.code,
                    price: message.data.price,
                    tick_time: message.data.tick_time,
                    volume: message.data.volume,
                    seq: message.data.seq
                });
            }
            // Priority 3: tick data at root level (fallback)
            else if (message.code && message.price) {
                this.processTickUpdate({
                    code: message.code,
                    price: message.price,
                    tick_time: message.tick_time,
                    volume: message.volume,
                    seq: message.seq
                });
            }
        } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : String(err);
            console.error(`❌ [AllTick Forex] Error parsing message:`, errorMessage);
        }
    }

    private processTickUpdate(item: AllTickSymbolData): void {
        const code = item.code;
        if (!code) return;

        // AllTick push data uses 'price' field, subscription responses use 'trade_price' or 'last_price'
        const price = Number.parseFloat(item.price || item.trade_price || item.last_price || '0');
        if (!price || price <= 0) {
            // Debug: Log when price is invalid
            if (Math.random() < 0.05) {
                console.warn(`⚠️ [AllTick] Invalid price for ${code}: price=${item.price}, trade_price=${item.trade_price}, last_price=${item.last_price}`);
            }
            return;
        }

        const mappedOriginal = this.symbolMapping.get(code) || fromAllTickSymbol(code) || code;
        const originalSymbol = mappedOriginal.includes('/') || mappedOriginal.includes(':') ? mappedOriginal : mappedOriginal;

        let timestamp = Number.parseInt(item.trade_tick_time || item.tick_time || '0', 10);
        if (timestamp < 1e12 && timestamp > 0) timestamp *= 1000;
        if (timestamp === 0) timestamp = Date.now();

        setCachedPrice(originalSymbol, price);

        if (this.io) {
            this.io.emit('price_update', {
                symbol: originalSymbol,
                price,
                timestamp,
            });
        }
    }

    // Stock WebSocket logic removed

    private startForexHeartbeat(): void {
        if (this.forexHeartbeat) clearInterval(this.forexHeartbeat);
        this.forexHeartbeat = setInterval(() => {
            if (this.forexWS && this.forexWS.readyState === WebSocket.OPEN) {
                this.forexWS.send(JSON.stringify({
                    cmd_id: 22000,
                    seq_id: Math.floor(Date.now() / 1000),
                    trace: `hb_${Date.now()}`,
                    data: {},
                }));
            }
        }, this.heartbeatInterval);
    }

    private stopForexHeartbeat(): void {
        if (this.forexHeartbeat) {
            clearInterval(this.forexHeartbeat);
            this.forexHeartbeat = null;
        }
    }

    // Stock heartbeat removed

    private cleanupIfNoClients(): void {
        if (this.connectedClients.size > 0) return;
        if (this.forexWS) {
            this.forexWS.close();
            this.forexWS = null;
        }
        this.stopForexHeartbeat();
        this.forexSymbols.clear();
        this.symbolMapping.clear();
        this.originalToAllTick.clear();
        this.lastForexPayload = '';
    }

    private inferCategory(symbol: string): string {
        const s = symbol.toUpperCase();
        if (s.includes('XAU') || s.includes('WTI') || s.includes('XAG')) return 'Commodities';
        if (s.includes('/')) return 'Forex';
        return 'Index';
    }
    // Translation handled via allowlist functions above

    public subscribeSymbols(symbols: string[], category?: string): void {
        if (!symbols || symbols.length === 0) return;

        const targetCategory = category || this.inferCategory(symbols[0] || '') || 'Forex';
        this.routeAndSubscribe(symbols, targetCategory);
    }
}

export const alltickWebSocketService = new AllTickWebSocketService();
