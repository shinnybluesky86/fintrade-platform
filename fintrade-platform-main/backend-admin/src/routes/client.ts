import express from "express";
import { requireAdmin, AuthedAdminRequest } from "../middlewares/auth.js";
import Account from "../models/Account";
import User from "../models/User";
import Transaction from "../models/Transaction";
import axios from "axios";

const router = express.Router();

/**
 * GET /api/admin/accounts/:id
 * Fetch account + related user + stats
 * Query by MongoDB _id
 */
router.get(
  "/accounts/:id",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const { id } = req.params;

      const account = await Account.findById(id).lean();
      if (!account) {
        return res.status(404).json({ message: "Account not found" });
      }

      // Fetch user from backend (not admin-backend's local User collection)
      const backendUrl = process.env.BACKEND_URL || "http://localhost:5000";
      let user: any = null;
      try {
        const userResponse = await axios.get(`${backendUrl}/api/users/${account.userId}`);
        user = userResponse.data;
      } catch (err) {
        console.warn(`Could not fetch user data for ${account.userId}`, err);
        user = await User.findById(account.userId).lean();
      }

      // Transactions stats
      const deposits = await Transaction.find({
        accountId: account._id,
        kind: "deposit",
        status: "Approved",
      }).lean();

      const totalDeposit = deposits.reduce((sum, d) => sum + d.amount, 0);

      res.json({
        success: true,
        account,
        user,
        stats: {
          openOrders: user?.openOrders || 0,
          closedOrders: user?.closedOrders || 0,
          pendingOrders: 0,
          logHistory: 0,
          balance: account.balance || 0,
          equity: account.equity || 0,
          margin: 0,
          freeMargin: 0,
          bonus: account.bonus || 0,
          credit: account.credit || 0,
          totalDeposit,
        },
      });
    } catch (err: any) {
      console.error("ClientManagement error:", err);
      res.status(500).json({ message: err.message || "Server error" });
    }
  }
);

export default router;
