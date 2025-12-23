import type { Request, Response, NextFunction } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

export type AdminRole = "superadmin" | "admin" | "worker";

export interface AdminAuthPayload extends JwtPayload {
  id: string;
  role: AdminRole;
}
export interface AuthedAdminRequest extends Request {
  auth?: AdminAuthPayload;
}

const JWT_SECRET =
  process.env.JWT_SECRET_ADMIN || process.env.JWT_SECRET || "admin_secret";
const JWT_EXPIRES_IN =
  process.env.JWT_EXPIRE || process.env.TOKEN_EXPIRY || "7d";

export const signAdminToken = (id: string, role: AdminRole) =>
  jwt.sign({ id, role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

/**
 * ✅ Your original middleware: verifies token and attaches req.auth.
 *    Leave it as-is.
 */
export const requireAdmin = (
  req: AuthedAdminRequest,
  res: Response,
  next: NextFunction
) => {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AdminAuthPayload;
    if (!decoded?.id || !decoded?.role)
      return res.status(401).json({ message: "Unauthorized" });
    req.auth = decoded;
    next();
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }
};

/**
 * 🔹 Alias so routes can use the name verifyAdminToken.
 *    This does the exact same thing as requireAdmin.
 */
export const verifyAdminToken = requireAdmin;

/**
 * 🔹 Role gate. Use after verifyAdminToken.
 *    Returns 403 if the authenticated admin does not have an allowed role.
 */
export const requireAdminRole =
  (allowed: AdminRole[] = ["admin", "superadmin"]) =>
  (req: AuthedAdminRequest, res: Response, next: NextFunction) => {
    const role = req.auth?.role;
    if (!role) return res.status(401).json({ message: "Unauthorized" });
    if (!allowed.includes(role))
      return res.status(403).json({ message: "Forbidden" });
    next();
  };
