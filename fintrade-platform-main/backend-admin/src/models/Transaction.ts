import mongoose, { Schema, Document, Model } from "mongoose";

export type TxKind = "deposit" | "withdrawal";
export type TxStatus = "Pending" | "Approved" | "Rejected";

export interface ITransaction extends Document {
  userId: mongoose.Types.ObjectId;
  accountId: mongoose.Types.ObjectId;
  accountDisplayId: string;
  kind: TxKind;
  method: string;
  amount: number;
  currency: "USD" | "EUR";
  status: TxStatus;
  note?: string;
  processedBy?: mongoose.Types.ObjectId;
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

const Transaction: Model<ITransaction> = mongoose.model<ITransaction>(
  "Transaction",
  txSchema
);
export default Transaction;
