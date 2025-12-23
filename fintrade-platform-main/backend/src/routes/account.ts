import express from "express";
import jwt from "jsonwebtoken";
import Account from "../models/Account.ts";
import { User } from "../models/User.js";
import Order from "../models/Order.js";
import {
  calculateEquity,
  calculateUsedMargin,
  calculateFreeMargin,
  calculateMarginLevel,
  calculateFloatingProfitLoss,
} from "../utils/tradingcalculations.ts";
import { fetchBatchPrices } from "../services/dataProxy.js";

const router = express.Router();

const auth = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token" });
  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "secret"
    ) as any;
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
};

// Navbar uses this endpoint
router.get("/my-accounts", auth, async (req: any, res) => {
  try {
    const docs = await Account.find({ userId: req.user.id })
      .sort({ type: 1 })
      .select("_id accountId type currency balance equity credit verified");

    return res.json({
      success: true,
      accounts: docs.map((a: any) => ({
        mongoId: a._id.toString(),
        accountId: a.accountId,
        type: a.type,
        currency: a.currency,
        balance: a.balance,
        equity: a.equity,
        credit: a.credit,
        verified: a.verified,
      })),
    });
  } catch (err: any) {
    return res
      .status(500)
      .json({ message: err.message || "Failed to fetch accounts" });
  }
});

/**
 * GET /api/accounts/stats/:accountId
 * Returns account statistics including used margin, profit/loss, and margin percentage
 * Calculated from open orders using proper trading calculation rules
 */
router.get("/stats/:accountId", auth, async (req: any, res) => {
  try {
    const { accountId } = req.params;
    
    // Verify account belongs to user and get balance
    const accDoc = await Account.findOne({
      _id: accountId,
      userId: req.user.id,
    }).select("_id accountId balance equity");

    if (!accDoc) {
      return res.status(404).json({ message: "Account not found" });
    }

    // Get all OPEN orders for the user with required fields
    const openOrders = await Order.find({
      userId: req.user.id,
      status: "open",
    })
      .select("symbol requiredMargin openPrice currentPrice contractSize volume orderType")
      .lean();

    // ✅ UPDATE: Refresh current prices for open orders before calculating P&L
    if (openOrders.length > 0) {
      try {
        const symbols: string[] = [
          ...new Set(openOrders.map((o: any) => o.symbol as string)),
        ];
        const prices = await fetchBatchPrices(symbols);

        await Promise.all(
          openOrders.map(async (order: any) => {
            const latestPrice = prices[order.symbol];
            if (latestPrice && latestPrice > 0) {
              const profit = calculateFloatingProfitLoss(
                order.openPrice,
                latestPrice,
                order.contractSize || 100000,
                order.volume,
                order.orderType
              );

              await Order.updateOne(
                { _id: order._id },
                { $set: { currentPrice: latestPrice, profit } }
              );

              order.currentPrice = latestPrice;
              order.profit = profit;
            }
          })
        );
      } catch (error) {
        console.error("Error updating order prices in GET /accounts/stats:", error);
        // Continue with existing prices if update fails
      }
    }

    // Calculate floating profit/loss for each OPEN order using latest prices
    let floatingProfitLoss = 0;
    const requiredMargins: number[] = [];

    for (const order of openOrders) {
      const contractSize = order.contractSize || 100000;
      // Use currentPrice when available, otherwise fall back to openPrice
      // This mirrors the logic in GET /api/orders/my so P&L is consistent
      const effectiveCurrentPrice =
        typeof order.currentPrice === "number" && order.currentPrice > 0
          ? order.currentPrice
          : order.openPrice;

      const floatingPL = calculateFloatingProfitLoss(
        order.openPrice,
        effectiveCurrentPrice,
        contractSize,
        order.volume,
        order.orderType
      );

      floatingProfitLoss += floatingPL;
      requiredMargins.push(order.requiredMargin || 0);
    }

    // Account-level balances
    const balance = accDoc.balance || 0;

    // Calculate used margin: sum of all required margins
    const usedMargin = calculateUsedMargin(requiredMargins);

    // Equity (for informational / margin-level purposes)
    const equity = calculateEquity(balance, floatingProfitLoss);

    // Trading "free margin" (legacy): Equity - UsedMargin (will move with floating P&L)
    const freeMargin = calculateFreeMargin(equity, usedMargin);

    // ✅ New: Static available balance for opening new trades
    // Business rule: availableBalance = balance - usedMargin (does NOT move with floating P&L)
    const availableBalance = Math.max(balance - usedMargin, 0);

    // Calculate margin level: MarginLevel = (Equity / UsedMargin) * 100
    const marginLevel = calculateMarginLevel(equity, usedMargin);
    const marginPercentage = isFinite(marginLevel) ? marginLevel : 0;

    return res.json({
      success: true,
      stats: {
        usedMargin,
        // ✅ By design: Profit or Loss is based ONLY on OPEN orders (floating P&L)
        profitOrLoss: floatingProfitLoss,
        floatingProfitLoss,
        marginPercentage,
        freeMargin,
        availableBalance,
        equity,
        balance, // Include balance for reference
      },
    });
  } catch (err: any) {
    return res
      .status(500)
      .json({ message: err.message || "Failed to fetch account stats" });
  }
});

/**
 * GET /api/accounts/current
 * Returns the user's current selected account. If not set, defaults to demo (or first).
 */
router.get("/current", auth, async (req: any, res) => {
  try {
    const user = await User.findById(req.user.id).select("currentAccountId");
    if (!user) return res.status(404).json({ message: "User not found" });

    let accDoc =
      user.currentAccountId &&
      (await Account.findOne({
        _id: user.currentAccountId,
        userId: req.user.id,
      }).select("_id accountId type currency balance equity credit verified"));

    // If not set or stale, set to demo or first account
    if (!accDoc) {
      accDoc =
        (await Account.findOne({
          userId: req.user.id,
          type: "demo",
        }).select(
          "_id accountId type currency balance equity credit verified"
        )) ||
        (await Account.findOne({
          userId: req.user.id,
        }).select(
          "_id accountId type currency balance equity credit verified"
        )) as any;

      if (accDoc) {
        user.currentAccountId = accDoc._id as any;
        await user.save();
      } else {
        return res.json({ account: null });
      }
    }

    return res.json({
      account: {
        mongoId: (accDoc as any)._id.toString(),
        accountId: accDoc.accountId,
        type: accDoc.type,
        currency: accDoc.currency,
        balance: accDoc.balance,
        equity: accDoc.equity,
        credit: accDoc.credit,
        verified: accDoc.verified,
      },
    });
  } catch (err: any) {
    return res
      .status(500)
      .json({ message: err.message || "Failed to fetch current account" });
  }
});

/**
 * PUT /api/accounts/current
 * Body: { accountId: string }  // mongo _id of Account
 * Sets the user's current selected account.
 */
router.put("/current", auth, async (req: any, res) => {
  try {
    const { accountId } = req.body as { accountId?: string };
    if (!accountId)
      return res.status(400).json({ message: "accountId is required" });

    const accDoc = await Account.findOne({
      _id: accountId,
      userId: req.user.id,
    }).select("_id accountId type currency balance equity credit verified");

    if (!accDoc) return res.status(404).json({ message: "Account not found" });

    await User.updateOne(
      { _id: req.user.id },
      { $set: { currentAccountId: accDoc._id } }
    );

    return res.json({
      success: true,
      account: {
        mongoId: (accDoc as any)._id.toString(),
        accountId: accDoc.accountId,
        type: accDoc.type,
        currency: accDoc.currency,
        balance: accDoc.balance,
        equity: accDoc.equity,
        credit: accDoc.credit,
        verified: accDoc.verified,
      },
    });
  } catch (err: any) {
    return res
      .status(500)
      .json({ message: err.message || "Failed to set current account" });
  }
});

export default router;
