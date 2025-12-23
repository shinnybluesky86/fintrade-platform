import express from "express";
import bcrypt from "bcryptjs";
import Admin from "../models/Admin.js";
import {
  requireAdmin,
  signAdminToken,
  type AuthedAdminRequest,
} from "../middlewares/auth.js";

const router = express.Router();

/**
 * PUBLIC: POST /api/auth/login
 * Email-only authentication.
 */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    // normalize email
    const normalizedEmail = String(email).trim().toLowerCase();

    // find strictly by email
    const admin = await Admin.findOne({ email: normalizedEmail }).select(
      "+password"
    );
    if (!admin) return res.status(401).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, admin.password);
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });

    const token = signAdminToken(admin._id.toString(), admin.role);
    return res.json({
      success: true,
      message: "Admin login successful",
      admin: {
        id: admin._id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
      token,
    });
  } catch (err: any) {
    return res.status(500).json({ message: err.message || "Login failed" });
  }
});

// PROTECTED
router.get("/me", requireAdmin, async (req: AuthedAdminRequest, res) => {
  const admin = await Admin.findById(req.auth!.id).select("-password");
  if (!admin) return res.status(404).json({ message: "Admin not found" });
  return res.json({ admin, role: admin.role });
});

router.post(
  "/change-password",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const { currentPassword, newPassword } = req.body as {
        currentPassword?: string;
        newPassword?: string;
      };
      if (!currentPassword || !newPassword)
        return res
          .status(400)
          .json({ message: "Both current and new passwords are required" });
      if (newPassword.length < 8)
        return res
          .status(400)
          .json({ message: "New password must be at least 8 characters" });

      const admin = await Admin.findById(req.auth!.id).select("+password");
      if (!admin) return res.status(404).json({ message: "Admin not found" });

      const ok = await bcrypt.compare(currentPassword, admin.password);
      if (!ok)
        return res
          .status(400)
          .json({ message: "Current password is incorrect" });

      const same = await bcrypt.compare(newPassword, admin.password);
      if (same)
        return res.status(400).json({
          message: "New password cannot be the same as current password",
        });

      admin.password = newPassword;
      await admin.save();
      return res.json({ message: "Password changed successfully" });
    } catch (err: any) {
      return res
        .status(500)
        .json({ message: err.message || "Something went wrong" });
    }
  }
);

export default router;
