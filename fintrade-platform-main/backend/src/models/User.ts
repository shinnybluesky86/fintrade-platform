import mongoose, { type Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";

export interface IUser extends Document {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password?: string;
  country?: string;
  accountType: "Demo" | "Live" | "Premium";
  balance: number;
  tradingBalance?: number;
  demoBalance: number;
  totalDeposit: number;
  totalWithdraw: number;
  pendingTickets: number;
  openOrders: number;
  closedOrders: number;
  profit: number;
  loss: number;
  isVerified: boolean;
  kycStatus: "pending" | "approved" | "rejected" | "none";
  kycDocuments: {
    docType?: string;
    uploadDoc?: string;
    gender?: string;
  };
  affiliate: string;
  offerName: string;
  role: "user";
  status: "active" | "suspended" | "banned";
  twoFactorEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLogin: Date;
  googleId?: string;
  twitterId?: string;
  authProvider?: "local" | "google" | "twitter";
  profilePicture?: string;

  // NEW fields
  agent: "No Agent" | "Super Admin" | "Admin" | "Worker";
  salesStatus:
    | "Select One"
    | "NEW"
    | "CALLBACK"
    | "NA"
    | "UNDER_AGE"
    | "DENY_REGISTRATION"
    | "DEPOSIT"
    | "NOT_INTERESTED"
    | "VOICE_MAIL"
    | "adel"
    | "Lose";

  /** Currently selected trading account (Mongo _id of Account) */
  currentAccountId?: mongoose.Types.ObjectId;

  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String },
    password: {
      type: String,
      required: function () {
        // @ts-ignore
        return !this.googleId && !this.twitterId;
      },
      minlength: 6,
      select: false,
    },
    country: { type: String },
    accountType: {
      type: String,
      enum: ["Demo", "Live", "Premium"],
      default: "Demo",
    },
    balance: { type: Number, default: 0 },
    tradingBalance: { type: Number, default: 0 },
    demoBalance: { type: Number, default: 10000 },
    totalDeposit: { type: Number, default: 0 },
    totalWithdraw: { type: Number, default: 0 },
    pendingTickets: { type: Number, default: 0 },
    openOrders: { type: Number, default: 0 },
    closedOrders: { type: Number, default: 0 },
    profit: { type: Number, default: 0 },
    loss: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: false },
    kycStatus: {
      type: String,
      enum: ["pending", "approved", "rejected", "none"],
      default: "none",
    },
    kycDocuments: {
      docType: String,
      uploadDoc: String,
      gender: String,
    },
    affiliate: { type: String, default: "" },
    offerName: { type: String, default: "" },
    role: { type: String, default: "user", immutable: true },
    status: {
      type: String,
      enum: ["active", "suspended", "banned"],
      default: "active",
    },
    twoFactorEnabled: { type: Boolean, default: false },
    lastLogin: { type: Date, default: Date.now },
    googleId: { type: String, sparse: true, unique: true },
    twitterId: { type: String, sparse: true, unique: true },
    authProvider: {
      type: String,
      enum: ["local", "google", "twitter"],
      default: "local",
    },
    profilePicture: { type: String, default: "" },

    // NEW
    t_id: {
      type: String,
      unique: true,
      index: true,
      default: () => new mongoose.Types.ObjectId().toString(),
    },
    agent: {
      type: String,
      enum: ["No Agent", "Super Admin", "Admin", "Worker"],
      default: "No Agent",
      index: true,
    },
    salesStatus: {
      type: String,
      enum: [
        "Select One",
        "NEW",
        "CALLBACK",
        "NA",
        "UNDER_AGE",
        "DENY_REGISTRATION",
        "DEPOSIT",
        "NOT_INTERESTED",
        "VOICE_MAIL",
        "adel",
        "Lose",
      ],
      default: "NEW",
      index: true,
    },

    // ✅ store which trading account the user is currently on
    currentAccountId: {
      type: Schema.Types.ObjectId,
      ref: "Account",
      default: null,
      index: true,
    },
  },
  { timestamps: true }
);

// Hash password
userSchema.pre("save", async function (next) {
  // @ts-ignore
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  // @ts-ignore
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  // @ts-ignore
  return await bcrypt.compare(candidatePassword, this.password);
};
// email index is already defined via unique: true in schema
// currentAccountId index is already defined via index: true in schema
userSchema.index({ status: 1 });
userSchema.index({ createdAt: -1 });
const User = mongoose.model<IUser>("User", userSchema);
export { User };
export default User;
