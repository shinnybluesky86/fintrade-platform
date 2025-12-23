/**
 * Price Cache Service
 * Caches symbol prices by category with configurable TTL
 * Reduces API calls when switching between categories
 */

interface CachedPriceData {
  prices: Record<string, number>;
  symbolMetadata: Record<string, { name: string; category: string; spread: number }>;
  symbols: string[];
  timestamp: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes (300 seconds)
const cache = new Map<string, CachedPriceData>();

/**
 * Get cached prices for a category
 */
export function getCachedPrices(category: string): CachedPriceData | null {
  const key = category.toLowerCase();
  const cached = cache.get(key);

  if (!cached) {
    return null;
  }

  // Check if cache is expired
  const ageMs = Date.now() - cached.timestamp;
  if (ageMs > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }

  return cached;
}

/**
 * Set cached prices for a category
 */
export function setCachedPrices(
  category: string,
  prices: Record<string, number>,
  symbolMetadata: Record<string, { name: string; category: string; spread: number }>,
  symbols: string[]
): void {
  const key = category.toLowerCase();
  cache.set(key, {
    prices,
    symbolMetadata,
    symbols,
    timestamp: Date.now(),
  });
}

/**
 * Clear cache for a specific category or all categories
 */
export function clearCache(category?: string): void {
  if (category) {
    cache.delete(category.toLowerCase());
  } else {
    cache.clear();
  }
}

/**
 * Get cache age in milliseconds
 */
export function getCacheAge(category: string): number {
  const key = category.toLowerCase();
  const cached = cache.get(key);
  if (!cached) return -1;
  return Date.now() - cached.timestamp;
}

/**
 * Check if cache exists and is valid
 */
export function isCacheValid(category: string): boolean {
  const cached = getCachedPrices(category);
  return cached !== null;
}

/**
 * Pre-warm cache by fetching all categories
 * Runs in the background without blocking UI
 */
export async function prewarmCache(
  categories: string[],
  fetchFn: (category: string) => Promise<{ prices: Record<string, number>; symbolMetadata: Record<string, { name: string; category: string; spread: number }>; symbols: string[] }>
): Promise<void> {
  // Don't await - let it run in background
  (async () => {
    for (const category of categories) {
      // Skip if already cached and valid
      if (isCacheValid(category)) {
        continue;
      }

      try {
        const data = await fetchFn(category);
        // Transform prices format if needed
        const prices: Record<string, number> = {};
        Object.keys(data.prices).forEach((symbol) => {
          const priceValue = data.prices[symbol];
          if (typeof priceValue === 'number') {
            prices[symbol] = priceValue as number;
          } else if (priceValue && typeof priceValue === 'object' && 'price' in priceValue) {
            prices[symbol] = (priceValue as { price: number }).price;
          }
        });

        setCachedPrices(category, prices, data.symbolMetadata || {}, data.symbols || []);
      } catch (error) {
        console.warn(`Failed to prewarm cache for ${category}:`, error);
        // Continue with other categories
      }
    }
  })();
}
