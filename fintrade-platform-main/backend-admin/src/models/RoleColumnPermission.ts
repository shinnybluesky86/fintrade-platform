// src/models/RoleColumnPermission.ts
import mongoose, { Schema, type Document } from "mongoose";

export type AdminRole = "superadmin" | "admin" | "worker";

export const USER_TABLE_COLUMNS = [
  "ID",
  "Online",
  "First Name",
  "Last Name",
  "Phone",
  "Email",
  "Country",
  "Sales Status",
  "Signup Date",
  "Agent",
  "Action",
] as const;

export interface IRoleColumnPermission extends Document {
  role: AdminRole;
  table: "Users";
  columns: string[];
}

const roleColumnPermissionSchema = new Schema<IRoleColumnPermission>(
  {
    role: {
      type: String,
      enum: ["superadmin", "admin", "worker"],
      required: true,
      unique: true,
    },
    table: { type: String, enum: ["Users"], default: "Users" },
    columns: [{ type: String, required: true }],
  },
  { timestamps: true }
);

const RoleColumnPermission = mongoose.model<IRoleColumnPermission>(
  "RoleColumnPermission",
  roleColumnPermissionSchema
);
export default RoleColumnPermission;
