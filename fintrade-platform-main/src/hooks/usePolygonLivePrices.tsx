// hooks/usePolygonLivePrices.ts
import { useEffect, useState } from "react";

export interface PriceData {
  symbol: string;
  lastPrice: number;
  timestamp: number;
}

export function usePolygonLivePrices(symbols: string[], apiKey: string) {
  const [prices, setPrices] = useState<Record<string, PriceData>>({});

  useEffect(() => {
    if (!symbols.length) return;

    // Massive WebSocket for Forex/Crypto/Stocks (Polygon was acquired by Massive)
    // Choose the correct cluster: crypto, forex, or stocks
    const ws = new WebSocket(`wss://socket.massive.com/forex`);

    ws.onopen = () => {
      console.log("Connected to Massive WebSocket");
      // Authenticate
      ws.send(JSON.stringify({ action: "auth", params: apiKey }));

      // Subscribe to given symbols
      ws.send(JSON.stringify({ action: "subscribe", params: symbols.join(",") }));
    };

    ws.onmessage = (event) => {
      const messages = JSON.parse(event.data);

      messages.forEach((msg: any) => {
        // Forex trades come with event type "C" (current price)
        if (msg.ev === "C") {
          setPrices((prev) => ({
            ...prev,
            [msg.pair]: {
              symbol: msg.pair,
              lastPrice: msg.p,
              timestamp: msg.t,
            },
          }));
        }
      });
    };

    ws.onerror = (err) => {
      console.error("Massive WebSocket error", err);
    };

    return () => {
      ws.close();
    };
  }, [symbols, apiKey]);

  return prices;
}
