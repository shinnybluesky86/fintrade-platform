import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthPayload {
  id: string;
  role: "user" | "admin";
}

export interface AuthedRequest extends Request {
  auth?: AuthPayload;
}

export const requireAuth = (
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "secret"
    ) as AuthPayload;
    req.auth = { id: decoded.id, role: decoded.role };
    next();
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }
};
