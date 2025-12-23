import express from "express";
import { requireAdmin, AuthedAdminRequest } from "../middlewares/auth.js";
import Transaction from "../models/Transaction.ts";
import Account from "../models/Account.ts";

const router = express.Router();

/**
 * GET /api/finance/transactions?kind=deposit|withdrawal|all&status=Pending|Approved|Rejected&q=search
 */
router.get(
  "/transactions",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const { kind, status, q } = req.query as {
        kind?: "deposit" | "withdrawal" | "all";
        status?: "Pending" | "Approved" | "Rejected";
        q?: string;
      };

      const query: any = {};
      if (kind && kind !== "all") query.kind = kind;
      if (status) query.status = status;

      // Basic search on accountDisplayId or method
      if (q) {
        query.$or = [
          { accountDisplayId: new RegExp(q, "i") },
          { method: new RegExp(q, "i") },
        ];
      }

      const list = await Transaction.find(query).sort({ createdAt: -1 }).lean();

      return res.json({ transactions: list });
    } catch (err: any) {
      return res
        .status(500)
        .json({ message: err.message || "Failed to fetch transactions" });
    }
  }
);

/**
 * PATCH /api/finance/transactions/:id/approve
 * If deposit => add to account.balance
 * If withdrawal => subtract from account.balance
 */
router.patch(
  "/transactions/:id/approve",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const tx = await Transaction.findById(req.params.id);
      if (!tx)
        return res.status(404).json({ message: "Transaction not found" });
      if (tx.status !== "Pending")
        return res
          .status(400)
          .json({ message: "Only pending transactions can be approved" });

      const account = await Account.findById(tx.accountId);
      if (!account)
        return res.status(404).json({ message: "Account not found" });

      if (tx.kind === "withdrawal") {
        if (account.balance < tx.amount)
          return res
            .status(400)
            .json({ message: "Insufficient balance on account" });
        account.balance -= tx.amount;
        account.equity = Math.max(0, account.equity - tx.amount);
      } else {
        // deposit
        account.balance += tx.amount;
        account.equity += tx.amount;
      }
      await account.save();

      tx.status = "Approved";
      tx.processedBy = req.auth!.id as any;
      tx.processedAt = new Date();
      await tx.save();

      return res.json({ success: true, transaction: tx });
    } catch (err: any) {
      return res
        .status(500)
        .json({ message: err.message || "Failed to approve" });
    }
  }
);

/**
 * PATCH /api/finance/transactions/:id/reject
 */
router.patch(
  "/transactions/:id/reject",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const { note } = req.body as { note?: string };
      const tx = await Transaction.findById(req.params.id);
      if (!tx)
        return res.status(404).json({ message: "Transaction not found" });
      if (tx.status !== "Pending")
        return res
          .status(400)
          .json({ message: "Only pending transactions can be rejected" });

      tx.status = "Rejected";
      tx.note = note;
      tx.processedBy = req.auth!.id as any;
      tx.processedAt = new Date();
      await tx.save();

      return res.json({ success: true, transaction: tx });
    } catch (err: any) {
      return res
        .status(500)
        .json({ message: err.message || "Failed to reject" });
    }
  }
);

export default router;
