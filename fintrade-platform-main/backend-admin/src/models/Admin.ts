import mongoose, { type Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";

export interface IAdmin extends Document {
  username: string;
  name: string;
  email: string;
  password: string;
  role: "superadmin" | "admin" | "worker";
  permissions: {
    users: boolean;
    workers: boolean;
    deposits: boolean;
    withdrawals: boolean;
    trades: boolean;
    reports: boolean;
    settings: boolean;
    support: boolean;
    leads: boolean;
    finance: boolean;
    retention: boolean;
    sales: boolean;
  };
  dataFieldVisibility: { users: string[]; leads: string[] };
  searchFilterVisibility: { users: string[]; leads: string[] };
  status: "online" | "offline";
  lastLogin: Date;
  createdBy?: mongoose.Types.ObjectId;
  autoLead: boolean;
  voipExt: string;
  contact: string;
}

const adminSchema = new Schema<IAdmin>(
  {
    username: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 6, select: false },
    role: {
      type: String,
      enum: ["superadmin", "admin", "worker"],
      required: true,
    },
    permissions: {
      users: { type: Boolean, default: false },
      workers: { type: Boolean, default: false },
      deposits: { type: Boolean, default: false },
      withdrawals: { type: Boolean, default: false },
      trades: { type: Boolean, default: false },
      reports: { type: Boolean, default: false },
      settings: { type: Boolean, default: false },
      support: { type: Boolean, default: false },
      leads: { type: Boolean, default: false },
      finance: { type: Boolean, default: false },
      retention: { type: Boolean, default: false },
      sales: { type: Boolean, default: false },
    },
    dataFieldVisibility: {
      users: [{ type: String }],
      leads: [{ type: String }],
    },
    searchFilterVisibility: {
      users: [{ type: String }],
      leads: [{ type: String }],
    },
    status: { type: String, enum: ["online", "offline"], default: "offline" },
    lastLogin: { type: Date, default: Date.now },
    createdBy: { type: Schema.Types.ObjectId, ref: "Admin" },
    autoLead: { type: Boolean, default: false },
    voipExt: { type: String, default: "" },
    contact: { type: String, default: "" },
  },
  { timestamps: true }
);

adminSchema.pre("save", function (next) {
  if (this.isNew) {
    if (this.role === "superadmin") {
      this.permissions = {
        users: true,
        workers: true,
        deposits: true,
        withdrawals: true,
        trades: true,
        reports: true,
        settings: true,
        support: true,
        leads: true,
        finance: true,
        retention: true,
        sales: true,
      };
    } else if (this.role === "admin") {
      this.permissions = {
        users: true,
        workers: false,
        deposits: true,
        withdrawals: true,
        trades: true,
        reports: true,
        settings: false,
        support: true,
        leads: true,
        finance: true,
        retention: true,
        sales: true,
      };
    } else {
      this.permissions = {
        users: false,
        workers: false,
        deposits: false,
        withdrawals: false,
        trades: false,
        reports: false,
        settings: false,
        support: true,
        leads: true,
        finance: false,
        retention: false,
        sales: false,
      };
    }
  }
  next();
});

adminSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

const Admin = mongoose.model<IAdmin>("Admin", adminSchema);
export default Admin;
