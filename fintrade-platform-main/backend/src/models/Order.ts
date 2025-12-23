import mongoose, { Schema, type Document, type Model } from "mongoose";

export type OrderType = "Buy" | "Sell";
export type OrderStatus = "open" | "closed" | "pending";

export interface IOrder extends Document {
  userId: mongoose.Types.ObjectId; // Reference to User
  orderId: string; // Unique order identifier like "ORD-001"
  name: string; // User's full name for quick access
  date: Date; // Order date
  symbol: string; // Trading pair like "EUR/USD"
  orderType: OrderType; // "Buy" or "Sell"
  volume: number; // Order volume (lot size)
  openPrice: number; // Price when order was opened
  currentPrice: number; // Current market price
  requiredMargin: number; // Required margin in USD
  contractSize: number; // Contract size (from symbol configuration)
  leverage: number; // Leverage ratio (e.g., 400 for 1:400)
  stopLoss?: number; // Stop loss price
  takeProfit?: number; // Take profit price
  profit: number; // Current profit/loss in USD (floating for open, realized for closed)
  fee: number; // Trading fee/commission deducted when order closes
  status: OrderStatus; // Order status
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    orderId: {
      type: String,
      required: true, // Will be generated in pre-validate hook
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    symbol: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    orderType: {
      type: String,
      enum: ["Buy", "Sell"],
      required: true,
      index: true,
    },
    volume: {
      type: Number,
      required: true,
      min: 0.01,
    },
    openPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    currentPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    requiredMargin: {
      type: Number,
      required: true,
      min: 0,
    },
    contractSize: {
      type: Number,
      required: true,
      min: 1,
    },
    leverage: {
      type: Number,
      required: true,
      default: 400, // Default 1:400 leverage
      min: 1,
    },
    stopLoss: {
      type: Number,
      min: 0,
    },
    takeProfit: {
      type: Number,
      min: 0,
    },
    profit: {
      type: Number,
      required: true,
      default: 0,
    },
    fee: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ["open", "closed", "pending"],
      default: "open",
      index: true,
    },
  },
  { timestamps: true }
);

// Indexes for common queries
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ userId: 1, status: 1 });
orderSchema.index({ symbol: 1, status: 1 });
orderSchema.index({ orderType: 1, status: 1 });
orderSchema.index({ date: -1 });

const Order: Model<IOrder> = mongoose.model<IOrder>("Order", orderSchema);

// Generate unique order ID with auto-increment before validation
orderSchema.pre<IOrder>("validate", async function (next) {
  if (!this.orderId) {
    try {
      // Find the highest existing orderId
      const lastOrder = await Order.findOne()
        .sort({ orderId: -1 })
        .select("orderId")
        .lean();

      let nextNumber = 1;
      
      if (lastOrder?.orderId) {
        // Extract number from orderId (e.g., "ORD-001" -> 1)
        const match = lastOrder.orderId.match(/ORD-(\d+)/);
        if (match && match[1]) {
          nextNumber = Number.parseInt(match[1], 10) + 1;
        }
      }

      // Generate new orderId with zero-padded number
      this.orderId = `ORD-${String(nextNumber).padStart(3, "0")}`;
    } catch (error) {
      // Fallback to timestamp if something goes wrong
      this.orderId = `ORD-${Date.now()}`;
    }
  }
  next();
});

export default Order;

