import express from "express";
import { requireAuth, type AuthedRequest } from "../middlewares/auth.js";
import Account from "../models/Account.js";
import Transaction from "../models/Transaction.js";

const router = express.Router();

/**
 * POST /api/transactions/withdraw
 * Body: { accountId: string (mongo), amount: number, method: string, currency?: 'USD'|'EUR' }
 * Creates a Pending withdrawal; funds are deducted only on admin approval.
 */
router.post("/withdraw", requireAuth, async (req: AuthedRequest, res) => {
  try {
    if (!req.auth || req.auth.role !== "user")
      return res.status(403).json({ message: "Forbidden" });

    const { accountId, amount, method, currency } = req.body as {
      accountId?: string;
      amount?: number;
      method?: string;
      currency?: "USD" | "EUR";
    };

    if (!accountId || !amount || !method)
      return res
        .status(400)
        .json({ message: "accountId, amount, method are required" });

    if (amount <= 0)
      return res.status(400).json({ message: "Amount must be > 0" });

    const account = await Account.findOne({
      _id: accountId,
      userId: req.auth.id,
    });
    if (!account) return res.status(404).json({ message: "Account not found" });

    // 🚫 Block withdrawals for demo accounts
    if (account.type === "demo") {
      return res.status(400).json({ message: "Demo accounts cannot withdraw" });
    }

    // 🚫 Block withdrawals for live accounts that are not verified
    if (account.type === "live" && !account.verified) {
      return res
        .status(400)
        .json({ message: "Verify your live account to withdraw" });
    }

    // For withdrawals, ensure enough equity/balance (pick balance for now)
    if (account.balance < amount)
      return res.status(400).json({ message: "Insufficient balance" });

    const tx = await Transaction.create({
      userId: req.auth.id,
      accountId: account._id,
      accountDisplayId: account.accountId,
      kind: "withdrawal",
      method,
      amount,
      currency: currency || account.currency,
      status: "Pending",
    });

    return res.status(201).json({ success: true, transaction: tx });
  } catch (err: any) {
    console.error("withdraw error", err);
    return res
      .status(500)
      .json({ message: err.message || "Failed to create withdrawal" });
  }
});

router.post("/deposit", requireAuth, async (req: AuthedRequest, res) => {
  try {
    if (!req.auth || req.auth.role !== "user") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { accountId, amount, method, type, currency } = req.body as {
      accountId?: string;
      amount?: number;
      method?: string;
      type?: string; // Balance or Margin
      currency?: "USD" | "EUR";
    };

    if (!accountId || !amount || !method || !type) {
      return res.status(400).json({
        message: "accountId, amount, method and type are required",
      });
    }

    if (amount <= 0) {
      return res.status(400).json({ message: "Amount must be greater than 0" });
    }

    const account = await Account.findOne({
      _id: accountId,
      userId: req.auth.id,
    });
    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    // 🚫 Block deposits for demo accounts
    if (account.type === "demo") {
      return res.status(400).json({ message: "Demo accounts cannot deposit" });
    }

    // 🚫 Block deposits for live accounts that are not verified
    if (account.type === "live" && !account.verified) {
      return res
        .status(400)
        .json({ message: "Verify your live account to deposit" });
    }

    // For now, we just record the type in note
    // (schema does not have dedicated "type" field)
    const tx = await Transaction.create({
      userId: req.auth.id,
      accountId: account._id,
      accountDisplayId: account.accountId,
      kind: "deposit",
      method,
      amount,
      currency: currency || account.currency || "USD",
      status: "Pending",
      note: `Deposit Type: ${type}`, // 👈 store Balance/Margin info here
    });

    return res.status(201).json({ success: true, transaction: tx });
  } catch (err: any) {
    console.error("deposit error", err);
    return res
      .status(500)
      .json({ message: err.message || "Failed to create deposit" });
  }
});

/**
 * GET /api/transactions/my?kind=withdrawal|deposit
 * Returns current user's transactions (default: all kinds)
 */
router.get("/my", requireAuth, async (req: AuthedRequest, res) => {
  try {
    if (!req.auth || req.auth.role !== "user") {
      return res.status(403).json({ message: "Forbidden" });
    }

    // optional query param: ?kind=deposit or ?kind=withdrawal
    const kind = req.query.kind as "deposit" | "withdrawal" | undefined;

    // always filter by the current user
    const query: any = { userId: req.auth.id };
    if (kind) query.kind = kind;

    // fetch and sort latest first
    const list = await Transaction.find(query).sort({ createdAt: -1 }).lean();

    return res.json({ transactions: list });
  } catch (err: any) {
    console.error("fetch /my error", err);
    return res.status(500).json({
      message: err.message || "Failed to fetch transactions",
    });
  }
});

export default router;
