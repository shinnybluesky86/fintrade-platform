// src/seeds/seedAdmins.ts
import Admin from "../models/Admin.js";

/**
 * Creates default Super Admin, Admin, and Worker if they don't exist.
 * Idempotent: rerunning won't duplicate.
 */
export async function seedAdmins() {
  const defaults = [
    {
      role: "superadmin" as const,
      name: "Super Admin",
      username: "superadmin",
      email: "superadmin@fintrade.com",
      password: "super123",
    },
    {
      role: "admin" as const,
      name: "Default Admin",
      username: "admin",
      email: "admin@fintrade.com",
      password: "admin123",
    },
    {
      role: "worker" as const,
      name: "Default Worker",
      username: "worker",
      email: "worker@fintrade.com",
      password: "worker123",
    },
  ];

  for (const def of defaults) {
    const existing = await Admin.findOne({ email: def.email }).select("_id");
    if (!existing) {
      await Admin.create({
        username: def.username,
        name: def.name,
        email: def.email,
        password: def.password, // hashed by pre-save hook
        role: def.role,
        status: "offline",
      });
      console.log(`[seedAdmins] created ${def.role}: ${def.email}`);
    } else {
      console.log(`[seedAdmins] exists ${def.role}: ${def.email}`);
    }
  }
}
