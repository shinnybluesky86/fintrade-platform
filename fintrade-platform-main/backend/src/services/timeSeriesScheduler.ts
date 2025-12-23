import { TIMEFRAME_CONFIGS, updateTimeSeriesBatch, getSymbolsToProcess } from './timeSeriesService';

interface ScheduledUpdate {
  timeframe: string;
  interval: NodeJS.Timeout | null;
  lastUpdate: Date;
}

class TimeSeriesScheduler {
  private schedules: Map<string, ScheduledUpdate> = new Map();
  private isRunning = false;
  private updatePromises: Map<string, Promise<void>> = new Map();

  /**
   * Start the scheduler for all timeframes
   */
  start(): void {
    if (this.isRunning) {
      console.log('⚠️  TimeSeriesScheduler is already running');
      return;
    }

    console.log('🚀 Starting TimeSeriesScheduler...');
    this.isRunning = true;

    // Set up schedules for each timeframe
    for (const config of TIMEFRAME_CONFIGS) {
      this.scheduleTimeframe(config);
    }

    console.log(`✅ TimeSeriesScheduler started with ${TIMEFRAME_CONFIGS.length} timeframes`);
  }

  /**
   * Schedule updates for a specific timeframe
   */
  private scheduleTimeframe(config: typeof TIMEFRAME_CONFIGS[0]): void {
    const schedule: ScheduledUpdate = {
      timeframe: config.name,
      interval: null,
      lastUpdate: new Date(0),
    };

    // Create interval for this timeframe
    schedule.interval = setInterval(async () => {
      await this.updateAllSymbols(config);
    }, config.updateIntervalMs);

    this.schedules.set(config.name, schedule);

    // Run initial update immediately (after a short delay to let server start)
    setTimeout(() => {
      this.updateAllSymbols(config);
    }, 5000); // 5 second delay after server start

    console.log(`⏰ Scheduled ${config.name} updates every ${config.updateIntervalMs / 1000}s`);
  }

  /**
   * Update all symbols for a specific timeframe
   */
  private async updateAllSymbols(config: typeof TIMEFRAME_CONFIGS[0]): Promise<void> {
    const schedule = this.schedules.get(config.name);
    if (!schedule) return;

    // Prevent concurrent updates for the same timeframe
    const existingPromise = this.updatePromises.get(config.name);
    if (existingPromise) {
      console.log(`⏳ Update for ${config.name} already in progress, skipping...`);
      return;
    }

    const updatePromise = (async () => {
      try {
        schedule.lastUpdate = new Date();
        const symbols = await getSymbolsToProcess();
        
        console.log(`\n🔄 Updating ${config.name} data for ${symbols.length} symbols...`);
        
        let successCount = 0;
        let errorCount = 0;
        let totalNewCandles = 0;

        // Use batch API - process all symbols in one batch request
        // TwelveData batch API can handle multiple requests, but we'll process in chunks
        // to avoid hitting any limits (typically 50-100 requests per batch)
        const batchSize = 50; // Process 50 symbols at a time in batch
        for (let i = 0; i < symbols.length; i += batchSize) {
          const batch = symbols.slice(i, i + batchSize);
          
          try {
            const batchResults = await updateTimeSeriesBatch(batch, config);
            
            batchResults.forEach((result, symbol) => {
              if (result.success) {
                successCount++;
                totalNewCandles += result.newCandles;
                if (result.newCandles > 0) {
                  console.log(`  ${symbol}: ${result.newCandles} new candles`);
                }
              } else {
                errorCount++;
              }
            });
          } catch (error: any) {
            console.error(`Error in batch update for ${config.name}:`, error.message);
            errorCount += batch.length;
          }

          // Small delay between batches
          if (i + batchSize < symbols.length) {
            await new Promise(resolve => setTimeout(resolve, 500));
          }
        }

        console.log(`✅ ${config.name} update complete: ${successCount} success, ${errorCount} errors, ${totalNewCandles} new candles`);
      } catch (error: any) {
        console.error(`❌ Error updating ${config.name}:`, error.message);
      } finally {
        this.updatePromises.delete(config.name);
      }
    })();

    this.updatePromises.set(config.name, updatePromise);
    await updatePromise;
  }

  /**
   * Stop the scheduler
   */
  stop(): void {
    if (!this.isRunning) {
      return;
    }

    console.log('🛑 Stopping TimeSeriesScheduler...');
    this.isRunning = false;

    // Clear all intervals
    for (const schedule of this.schedules.values()) {
      if (schedule.interval) {
        clearInterval(schedule.interval);
      }
    }

    this.schedules.clear();
    this.updatePromises.clear();
    console.log('✅ TimeSeriesScheduler stopped');
  }

  /**
   * Get scheduler status
   */
  getStatus(): {
    isRunning: boolean;
    schedules: Array<{
      timeframe: string;
      lastUpdate: Date;
      nextUpdateIn: number;
    }>;
  } {
    const schedules = Array.from(this.schedules.entries()).map(([name, schedule]) => {
      const config = TIMEFRAME_CONFIGS.find(c => c.name === name);
      const nextUpdateIn = config
        ? Math.max(0, config.updateIntervalMs - (Date.now() - schedule.lastUpdate.getTime()))
        : 0;

      return {
        timeframe: name,
        lastUpdate: schedule.lastUpdate,
        nextUpdateIn,
      };
    });

    return {
      isRunning: this.isRunning,
      schedules,
    };
  }
}

// Singleton instance
export const timeSeriesScheduler = new TimeSeriesScheduler();

