import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IAccount extends Document {
  userId: mongoose.Types.ObjectId;
  accountId: string; // human friendly 7 digit id
  type: "demo" | "live";
  platform: "MT5" | "MT4";
  leverage: string;
  currency: "USD" | "EUR";
  balance: number;
  equity: number;
  credit: number;
  verified: boolean; // demo true, live false until KYC
  isFrozen: boolean; // Account frozen (can't open new trades)
  isLiquidated: boolean; // Account liquidated (all positions closed)
  frozenAt?: Date; // When account was frozen
  liquidatedAt?: Date; // When account was liquidated
  createdAt: Date;
  updatedAt: Date;
}

interface IAccountModel extends Model<IAccount> {
  generateUniqueAccountId(): Promise<string>;
}

const accountSchema = new Schema<IAccount>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    accountId: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ["demo", "live"], default: "demo" },
    platform: { type: String, enum: ["MT4", "MT5"], default: "MT5" },
    leverage: { type: String, default: "1:400" },
    currency: { type: String, enum: ["USD", "EUR"], default: "USD" },
    balance: { type: Number, default: 0 },
    equity: { type: Number, default: 0 },
    credit: { type: Number, default: 0 },
    verified: { type: Boolean, default: false },
    isFrozen: { type: Boolean, default: false },
    isLiquidated: { type: Boolean, default: false },
    frozenAt: { type: Date },
    liquidatedAt: { type: Date },
  },
  { timestamps: true }
);

// unique 7 digit numeric string
accountSchema.statics.generateUniqueAccountId =
  async function (): Promise<string> {
    let id: string;
    do {
      id = Math.floor(1000000 + Math.random() * 9000000).toString();
    } while (await this.exists({ accountId: id }));
    return id;
  };

// assign accountId and default verification before validation
accountSchema.pre<IAccount>("validate", async function (next) {
  if (!this.accountId) {
    const Model = this.constructor as IAccountModel;
    this.accountId = await Model.generateUniqueAccountId();
  }
  if (this.type === "demo") this.verified = true;
  next();
});

const Account = mongoose.model<IAccount, IAccountModel>(
  "Account",
  accountSchema
);
export default Account;
