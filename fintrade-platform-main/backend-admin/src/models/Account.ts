import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAccount extends Document {
  userId: string;
  accountId: string;
  type: "live" | "demo";
  currency?: string;
  balance?: number;
  equity?: number;
  credit?: number;
  verified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IAccount>(
  {
    userId: { type: String, required: true, index: true },
    accountId: { type: String, required: true, unique: true, index: true },
    type: {
      type: String,
      enum: ["live", "demo"],
      default: "live",
      index: true,
    },
    currency: String,
    balance: { type: Number, default: 0 },
    equity: { type: Number, default: 0 },
    credit: { type: Number, default: 0 },
    verified: { type: Boolean, default: false, index: true },
  },
  { timestamps: true, collection: "accounts" }
);

const Account: Model<IAccount> =
  mongoose.models.Account || mongoose.model<IAccount>("Account", schema);

export default Account;
