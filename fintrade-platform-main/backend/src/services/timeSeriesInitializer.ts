import { fetchAndStoreAllTimeframes, getSymbolsToProcess } from './timeSeriesService';
import { timeSeriesScheduler } from './timeSeriesScheduler';
import { DataCache } from '../models/MarketData';
import { TIMEFRAME_CONFIGS } from './timeSeriesService';

/**
 * Check if symbol has complete data for all timeframes
 */
async function hasCompleteData(symbol: string): Promise<boolean> {
  try {
    for (const timeframe of TIMEFRAME_CONFIGS) {
      const cache = await DataCache.findOne({ 
        symbol, 
        interval: timeframe.interval 
      }).lean();
      
      // Check if we have data and it's recent (within last 24 hours)
      if (!cache || cache.candleCount === 0) {
        return false;
      }
      
      // Check if data is too old (older than 2 days means we should refresh)
      const lastFetched = new Date(cache.lastFetched).getTime();
      const twoDaysAgo = Date.now() - (2 * 24 * 60 * 60 * 1000);
      if (lastFetched < twoDaysAgo) {
        return false;
      }
    }
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Initialize time series data on server start
 * This will crawl data for all symbols and all timeframes
 * Only fetches data if it doesn't exist or is outdated
 */
export async function initializeTimeSeriesData(forceRefresh = false): Promise<void> {
  console.log('\n🚀 Initializing Time Series Data...');
  console.log('📊 This may take several minutes depending on the number of symbols...\n');

  const symbols = await getSymbolsToProcess();
  console.log(`📋 Processing ${symbols.length} symbols...\n`);

  // Check existing data
  if (!forceRefresh) {
    console.log('🔍 Checking existing data in database...');
    let existingCount = 0;
    for (const symbol of symbols) {
      if (await hasCompleteData(symbol)) {
        existingCount++;
      }
    }
    console.log(`📊 Found complete data for ${existingCount}/${symbols.length} symbols\n`);
  }

  let successCount = 0;
  let errorCount = 0;
  let skippedCount = 0;

  // Process symbols in batches using batch API
  // Each symbol needs 7 timeframes, so we can process fewer symbols per batch
  // to stay within reasonable batch request limits
  const batchSize = 10; // Process 10 symbols at a time (70 requests per batch)
  const delayBetweenBatches = 1000; // 1 second between batches

  for (let i = 0; i < symbols.length; i += batchSize) {
    const batch = symbols.slice(i, i + batchSize);
    const batchNumber = Math.floor(i / batchSize) + 1;
    const totalBatches = Math.ceil(symbols.length / batchSize);

    console.log(`\n📦 Processing batch ${batchNumber}/${totalBatches} (${batch.length} symbols)...`);

    await Promise.allSettled(
      batch.map(async (symbol) => {
        try {
          // Skip if data already exists and we're not forcing refresh
          if (!forceRefresh && await hasCompleteData(symbol)) {
            skippedCount++;
            console.log(`⏭️  Skipping ${symbol} (data already exists)`);
            return;
          }

          console.log(`📥 Fetching and storing data for ${symbol}...`);
          await fetchAndStoreAllTimeframes(symbol);
          successCount++;
          console.log(`✅ Completed: ${symbol}`);
        } catch (error: any) {
          errorCount++;
          console.error(`❌ Error processing ${symbol}:`, error.message);
        }
      })
    );

    // Progress update
    const processed = Math.min(i + batchSize, symbols.length);
    const progress = ((processed / symbols.length) * 100).toFixed(1);
    console.log(`\n📊 Progress: ${processed}/${symbols.length} (${progress}%)`);

    // Delay between batches (except for the last one)
    if (i + batchSize < symbols.length) {
      console.log(`⏳ Waiting ${delayBetweenBatches / 1000}s before next batch...\n`);
      await new Promise(resolve => setTimeout(resolve, delayBetweenBatches));
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 Time Series Data Initialization Complete!');
  console.log('='.repeat(60));
  console.log(`✅ Success: ${successCount}`);
  console.log(`❌ Errors: ${errorCount}`);
  console.log(`⏭️  Skipped: ${skippedCount}`);
  console.log('='.repeat(60) + '\n');

  // Start the scheduler for periodic updates
  console.log('🚀 Starting periodic update scheduler...');
  timeSeriesScheduler.start();
  console.log('✅ Scheduler started\n');
}

/**
 * Initialize time series data in the background (non-blocking)
 */
export function initializeTimeSeriesDataAsync(): void {
  // Start initialization in the background
  initializeTimeSeriesData().catch((error) => {
    console.error('❌ Fatal error during time series initialization:', error);
  });
}

