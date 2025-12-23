import mongoose, { Schema, Document, Model } from "mongoose";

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
  stopLoss?: number; // Stop loss price
  takeProfit?: number; // Take profit price
  profit: number; // Current profit/loss in USD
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
      required: true,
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

// Generate unique order ID before saving
orderSchema.pre<IOrder>("save", async function (next) {
  if (!this.orderId) {
    const OrderModel = this.constructor as Model<IOrder>;
    let newOrderId: string;
    let counter = 1;
    do {
      newOrderId = `ORD-${String(counter).padStart(3, "0")}`;
      counter++;
      // Prevent infinite loop
      if (counter > 9999) {
        newOrderId = `ORD-${Date.now()}`;
        break;
      }
    } while (await OrderModel.exists({ orderId: newOrderId }));
    this.orderId = newOrderId;
  }
  next();
});

const Order: Model<IOrder> = mongoose.model<IOrder>("Order", orderSchema);
export default Order;

