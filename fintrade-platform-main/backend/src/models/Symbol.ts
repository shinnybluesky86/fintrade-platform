import mongoose, { Schema, type Document, type Model } from "mongoose";

export type SymbolCategory = "Forex" | "Crypto" | "Commodities" | "Indices" | "Stocks";

export interface ISymbol extends Document {
  symbol: string; // Trading symbol like "EUR/USD"
  name: string; // Display name like "Euro / US Dollar"
  category: SymbolCategory; // Category of the symbol
  spread: number; // Spread value
  enabled: boolean; // Whether the symbol is enabled for trading
  minVolume: number; // Minimum trading volume
  maxVolume: number; // Maximum trading volume
  leverage: number; // Leverage ratio (e.g., 500 for 1:500)
  contractSize: number; // Contract size (lot size per 1.0 lot, e.g., 100000 for forex, 1 for crypto)
  createdAt: Date;
  updatedAt: Date;
}

const symbolSchema = new Schema<ISymbol>(
  {
    symbol: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ["Forex", "Crypto", "Commodities", "Indices", "Stocks"],
      required: true,
      index: true,
    },
    spread: {
      type: Number,
      required: true,
      min: 0,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    minVolume: {
      type: Number,
      required: true,
      min: 0.001,
    },
    maxVolume: {
      type: Number,
      required: true,
      min: 0.001,
    },
    leverage: {
      type: Number,
      required: true,
      min: 1,
    },
    contractSize: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { timestamps: true }
);

// Indexes for common queries
symbolSchema.index({ category: 1, enabled: 1 });
symbolSchema.index({ symbol: 1, enabled: 1 });

// Ensure minVolume is less than maxVolume
symbolSchema.pre("save", function (next) {
  if (this.isModified("minVolume") || this.isModified("maxVolume") || this.isNew) {
    if (this.minVolume >= this.maxVolume) {
      return next(new Error("minVolume must be less than maxVolume"));
    }
  }
  next();
});

const Symbol: Model<ISymbol> = mongoose.models.Symbol || mongoose.model<ISymbol>("Symbol", symbolSchema);

export default Symbol;

