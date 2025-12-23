// hooks/useLivePrices.ts
import { useEffect, useState } from "react";
import { api } from "../services/api";

export interface PriceData {
  symbol: string;
  midPrice: number;
  buyPrice: number;
  sellPrice: number;
}

export function useLivePrices(symbols: string[], spread = 0.003) {
  const [prices, setPrices] = useState<Record<string, PriceData>>({});

  // useEffect(() => {
  //   let interval: NodeJS.Timeout;

  //   async function fetchPrices() {
  //     try {
  //       // Pass symbols as query parameter
  //       if (symbols.length === 0) {
  //         return;
  //       }
        
  //       const res = await api.get("/market/prices", {
  //         params: {
  //           symbols: symbols.join(",")
  //         }
  //       });

  //       const data = res.data;

  //       const newPrices: Record<string, PriceData> = {};
        
  //       // ULTRA PLAN: Backend now returns { prices: {...}, summary: {...} }
  //       // Check both old format (data[sym]) and new format (data.prices[sym])
  //       const priceData = data.prices || data; // Support both formats for compatibility
        
  //       for (const sym of symbols) {
  //         const priceObj = priceData[sym];
  //         const price = priceObj?.price || (typeof priceObj === 'number' ? priceObj : null);
          
  //         if (price && price > 0) {
  //           const mid = Number.parseFloat(String(price));
  //           newPrices[sym] = {
  //             symbol: sym,
  //             midPrice: mid,
  //             buyPrice: mid + spread,
  //             sellPrice: mid - spread,
  //           };
  //         }
  //       }
        
  //       // Log if no prices found for debugging
  //       if (Object.keys(newPrices).length === 0 && symbols.length > 0) {
  //         console.warn('⚠️ No prices received from API. Response:', data);
  //       }

  //       setPrices(newPrices);
        
  //       // Debug logging
  //       if (Object.keys(newPrices).length > 0) {
  //         console.log(`✅ useLivePrices: Received ${Object.keys(newPrices).length} prices`);
  //       } else {
  //         console.warn(`⚠️ useLivePrices: No prices received. Response:`, data);
  //       }
  //     } catch (err: any) {
  //       console.error("❌ useLivePrices: Error fetching prices", err);
  //       console.error("❌ Error details:", {
  //         message: err.message,
  //         response: err.response?.data,
  //         status: err.response?.status,
  //       });
  //     }
  //   }

  //   fetchPrices();
  //   interval = setInterval(fetchPrices, 5000);

  //   return () => clearInterval(interval);
  // }, [symbols, spread]);

  return prices;
}
