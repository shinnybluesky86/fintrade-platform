import type { Response, NextFunction } from "express";
import { User } from "../models/User.js";
import Account from "../models/Account.ts";
import type { AuthedRequest } from "./auth.js";

export const loadCurrentAccount = async (
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await User.findById(req.auth!.id, "currentAccount").lean();
    if (!user?.currentAccount) {
      return res.status(400).json({ message: "No current account selected" });
    }

    const acct = await Account.findOne({
      _id: user.currentAccount,
      userId: req.auth!.id,
    }).lean();

    if (!acct) {
      return res.status(404).json({ message: "Current account not found" });
    }

    (req as any).currentAccount = acct;
    next();
  } catch (err: any) {
    return res
      .status(500)
      .json({ message: err.message || "Failed to load current account" });
  }
};
