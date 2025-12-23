import mongoose, { Schema, type Document, type Model } from "mongoose";

// Candle data structure
export interface ICandleData {
  datetime: string;
  open: string;
  high: string;
  low: string;
  close: string;
}

// Timeframe data structure (1d, 5d, 1m, 3m, 6m, 1y, 5y)
export interface ITimeframeData {
  "1d"?: ICandleData[];
  "5d"?: ICandleData[];
  "1m"?: ICandleData[];
  "3m"?: ICandleData[];
  "6m"?: ICandleData[];
  "1y"?: ICandleData[];
  "5y"?: ICandleData[];
}

// Market data structure for a symbol
export interface IMarketDataCache extends Document {
  symbol: string; // Display name (e.g., "EURUSD", "GBPUSD")
  marketdata: ITimeframeData;
  lastUpdated: Date;
  createdAt: Date;
}

const CandleDataSchema = new Schema<ICandleData>({
  datetime: { type: String, required: true },
  open: { type: String, required: true },
  high: { type: String, required: true },
  low: { type: String, required: true },
  close: { type: String, required: true },
}, { _id: false });

const TimeframeDataSchema = new Schema<ITimeframeData>({
  "1d": { type: [CandleDataSchema], default: [] },
  "5d": { type: [CandleDataSchema], default: [] },
  "1m": { type: [CandleDataSchema], default: [] },
  "3m": { type: [CandleDataSchema], default: [] },
  "6m": { type: [CandleDataSchema], default: [] },
  "1y": { type: [CandleDataSchema], default: [] },
  "5y": { type: [CandleDataSchema], default: [] },
}, { _id: false });

const MarketDataCacheSchema = new Schema<IMarketDataCache>(
  {
    symbol: { type: String, required: true, unique: true, index: true },
    marketdata: { type: TimeframeDataSchema, required: true },
    lastUpdated: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

// Index for fast queries
MarketDataCacheSchema.index({ symbol: 1 });

export const MarketDataCache: Model<IMarketDataCache> =
  mongoose.models.MarketDataCache ||
  mongoose.model<IMarketDataCache>("MarketDataCache", MarketDataCacheSchema);

