import mongoose, { Schema, type Document, type Model } from "mongoose";

// Historical candle data stored in database
export interface IMarketCandle extends Document {
  symbol: string;
  interval: string; // "1min", "5min", "1day", etc.
  time: number; // Unix timestamp
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
  createdAt: Date;
  updatedAt: Date;
}

// Index for fast queries
const MarketCandleSchema = new Schema<IMarketCandle>(
  {
    symbol: { type: String, required: true, index: true },
    interval: { type: String, required: true, index: true },
    time: { type: Number, required: true, index: true },
    open: { type: Number, required: true },
    high: { type: Number, required: true },
    low: { type: Number, required: true },
    close: { type: Number, required: true },
    volume: { type: Number },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient queries: symbol + interval + time
MarketCandleSchema.index({ symbol: 1, interval: 1, time: -1 });

// Prevent duplicates
MarketCandleSchema.index({ symbol: 1, interval: 1, time: 1 }, { unique: true });

export const MarketCandle: Model<IMarketCandle> =
  mongoose.models.MarketCandle ||
  mongoose.model<IMarketCandle>("MarketCandle", MarketCandleSchema);

// Cache metadata - tracks what data we have
export interface IDataCache extends Document {
  symbol: string;
  interval: string;
  oldestTime: number; // Oldest candle we have
  newestTime: number; // Newest candle we have
  candleCount: number;
  lastFetched: Date;
  lastUpdated: Date;
}

const DataCacheSchema = new Schema<IDataCache>(
  {
    symbol: { type: String, required: true, index: true },
    interval: { type: String, required: true, index: true },
    oldestTime: { type: Number, required: true },
    newestTime: { type: Number, required: true },
    candleCount: { type: Number, default: 0 },
    lastFetched: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

DataCacheSchema.index({ symbol: 1, interval: 1 }, { unique: true });

export const DataCache: Model<IDataCache> =
  mongoose.models.DataCache ||
  mongoose.model<IDataCache>("DataCache", DataCacheSchema);

