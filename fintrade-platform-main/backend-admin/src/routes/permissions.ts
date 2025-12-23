// src/routes/permissions.ts
import express from "express";
import RoleColumnPermission, {
  USER_TABLE_COLUMNS,
} from "../models/RoleColumnPermission.ts";
import { requireAdmin, type AuthedAdminRequest } from "../middlewares/auth.js";

const router = express.Router();

const DEFAULTS: Record<string, string[]> = {
  superadmin: [...USER_TABLE_COLUMNS],
  admin: [...USER_TABLE_COLUMNS],
  worker: [
    "ID",
    "Online",
    "First Name",
    "Last Name",
    "Phone",
    "Country",
    "Sales Status",
    "Signup Date",
    "Agent",
    "Action",
  ],
};

async function ensureDefaults() {
  for (const role of ["superadmin", "admin", "worker"] as const) {
    const found = await RoleColumnPermission.findOne({ role });
    if (!found) {
      await RoleColumnPermission.create({
        role,
        table: "Users",
        columns: DEFAULTS[role],
      });
    }
  }
}

router.get(
  "/column-permissions",
  requireAdmin,
  async (_req: AuthedAdminRequest, res) => {
    await ensureDefaults();
    const rows = await RoleColumnPermission.find().lean();
    res.json({
      success: true,
      table: "Users",
      roles: rows.map((r) => ({
        role: r.role,
        columns: r.columns,
      })),
      allColumns: USER_TABLE_COLUMNS,
    });
  }
);

router.put(
  "/column-permissions",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    const { roles } = req.body as {
      roles: Array<{
        role: "superadmin" | "admin" | "worker";
        columns: string[];
      }>;
    };
    if (!Array.isArray(roles) || roles.length === 0) {
      return res.status(400).json({ message: "roles array required" });
    }

    const allowed = new Set(USER_TABLE_COLUMNS);
    for (const r of roles) {
      if (!r.role || !Array.isArray(r.columns))
        return res.status(400).json({ message: "invalid payload" });
      for (const c of r.columns) {
        if (!allowed.has(c)) {
          return res.status(400).json({ message: `Invalid column: ${c}` });
        }
      }
    }

    await ensureDefaults();

    await Promise.all(
      roles.map((r) =>
        RoleColumnPermission.updateOne(
          { role: r.role },
          { $set: { table: "Users", columns: r.columns } },
          { upsert: true }
        )
      )
    );

    res.json({ success: true });
  }
);

export default router;
