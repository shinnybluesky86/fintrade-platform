import mongoose, { Schema, type Document, type Model } from "mongoose";

export type TxKind = "deposit" | "withdrawal";
export type TxStatus = "Pending" | "Approved" | "Rejected";

export interface ITransaction extends Document {
  userId: mongoose.Types.ObjectId; // who requested
  accountId: mongoose.Types.ObjectId; // Account._id (mongo id)
  accountDisplayId: string; // 7-digit accountId for UI
  kind: TxKind; // deposit | withdrawal
  method: string; // Bank Transfer | Crypto Wallet | PayPal | etc
  amount: number;
  currency: "USD" | "EUR";
  status: TxStatus;
  note?: string;
  processedBy?: mongoose.Types.ObjectId; // Admin who processed
  processedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const txSchema = new Schema<ITransaction>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    accountId: {
      type: Schema.Types.ObjectId,
      ref: "Account",
      required: true,
      index: true,
    },
    accountDisplayId: { type: String, required: true },
    kind: { type: String, enum: ["deposit", "withdrawal"], required: true },
    method: { type: String, required: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, enum: ["USD", "EUR"], default: "USD" },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
      index: true,
    },
    note: { type: String },
    processedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
    processedAt: { type: Date },
  },
  { timestamps: true }
);
txSchema.index({ userId: 1, createdAt: -1 });
txSchema.index({ accountId: 1, status: 1 });
txSchema.index({ status: 1, createdAt: -1 });
txSchema.index({ kind: 1, status: 1 });
const Transaction: Model<ITransaction> = mongoose.model<ITransaction>(
  "Transaction",
  txSchema
);
export default Transaction;
