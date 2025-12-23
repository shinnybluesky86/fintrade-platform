import express from "express";
import mongoose from "mongoose";
import { requireAuth, type AuthedRequest } from "../middlewares/auth.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Account from "../models/Account.js";
import Symbol from "../models/Symbol.js";
import {
  calculateRequiredMargin,
  calculateFloatingProfitLoss,
  calculateProfitLoss,
  parseLeverage,
  calculateEquity,
  calculateUsedMargin,
  calculateFreeMargin,
  calculateMaintenanceMargin,
  calculateMarginLevel,
  getAccountStatus,
} from "../utils/tradingcalculations.js";
import { fetchBatchPrices } from "../services/dataProxy.js";
import { updateAccountStatus } from "../services/accountStatusUpdater.js";

const router = express.Router();

// Health check endpoint to verify route is registered
router.get("/health", (_req, res) => {
  res.json({ status: "ok", message: "Orders route is working" });
});

/**
 * POST /api/orders/create
 * Body: {
 *   symbol: string,
 *   orderType: "Buy" | "Sell",
 *   volume: number,
 *   openPrice: number,
 *   currentPrice: number,
 *   accountId?: string, // Account ID (optional, will use current account)
 *   stopLoss?: number,
 *   takeProfit?: number
 * }
 * Creates a new trading order using proper trading calculation rules
 */
router.post("/create", requireAuth, async (req: AuthedRequest, res) => {
  try {
    if (!req.auth || req.auth.role !== "user")
      return res.status(403).json({ message: "Forbidden" });

    const {
      symbol,
      orderType,
      volume,
      openPrice,
      currentPrice,
      accountId,
      stopLoss,
      takeProfit,
    } = req.body as {
      symbol?: string;
      orderType?: "Buy" | "Sell";
      volume?: number;
      openPrice?: number;
      currentPrice?: number;
      accountId?: string;
      stopLoss?: number;
      takeProfit?: number;
    };

    // Validate required fields
    if (!symbol || !orderType || !volume || !openPrice || !currentPrice) {
      return res.status(400).json({
        message: "symbol, orderType, volume, openPrice, and currentPrice are required",
      });
    }

    // Validate orderType
    if (orderType !== "Buy" && orderType !== "Sell") {
      return res.status(400).json({ message: "orderType must be 'Buy' or 'Sell'" });
    }

    // Validate numeric fields
    if (volume <= 0 || openPrice <= 0 || currentPrice <= 0) {
      return res.status(400).json({
        message: "volume, openPrice, and currentPrice must be greater than 0",
      });
    }

    // Get user information
    const user = await User.findById(req.auth.id).select("firstName lastName currentAccountId");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Get account to retrieve leverage and balance
    const account = accountId
      ? await Account.findOne({ _id: accountId, userId: req.auth.id })
      : await Account.findOne({ _id: user.currentAccountId, userId: req.auth.id });

    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    // ✅ CHECK 1: Balance-based account availability
    // Business rule: Account is globally blocked from opening ANY new orders
    // only when the balance reaches zero or below.
    if ((account.balance || 0) <= 0) {
      return res.status(400).json({
        message:
          "Account balance is zero. Please deposit funds before opening new orders.",
      });
    }

    // Get symbol information - MUST have symbol with leverage defined
    const symbolDoc = await Symbol.findOne({ symbol }).lean();
    if (!symbolDoc) {
      return res.status(404).json({ 
        message: `Symbol '${symbol}' not found. Please select a valid trading symbol.` 
      });
    }

    if (!symbolDoc.leverage || symbolDoc.leverage <= 0) {
      return res.status(400).json({ 
        message: `Symbol '${symbol}' does not have valid leverage configured. Please contact support.` 
      });
    }

    // ✅ REQUIREMENT: contractSize must be configured on symbol - reject if missing/invalid
    if (!symbolDoc.contractSize || symbolDoc.contractSize < 1) {
      return res.status(400).json({ 
        message: `Symbol '${symbol}' does not have a valid contract size configured (must be >= 1). Please ask the administrator to configure the contract size for this symbol.` 
      });
    }

    const contractSize = symbolDoc.contractSize;
    // ✅ REQUIREMENT: Always use symbol-level leverage only (no account-level fallback)
    // Note: leverage is guaranteed to be a valid number due to checks above
    const leverage = symbolDoc.leverage!;

    // ✅ DEBUG: Log leverage calculation to ensure it's correct
    console.log(`[Order Create] Symbol: ${symbol}, Leverage: ${leverage}, Volume: ${volume}, Price: ${openPrice}, ContractSize: ${contractSize}`);

    // Calculate required margin for NEW order
    // Formula: RequiredMargin = (Volume * ContractSize * Price) / Leverage
    const requiredMargin = calculateRequiredMargin(volume, openPrice, contractSize, leverage);
    
    // ✅ DEBUG: Log required margin calculation
    console.log(`[Order Create] Required Margin: ${requiredMargin} (Formula: (${volume} * ${contractSize} * ${openPrice}) / ${leverage} = ${(volume * contractSize * openPrice) / leverage})`);

    // ✅ CHECK 2: Get all open orders to calculate current margin status
    const openOrders = await Order.find({
      userId: req.auth.id,
      status: "open",
    }).lean();

    // Calculate current floating P/L from all open orders
    let totalFloatingPL = 0;
    const currentRequiredMargins: number[] = [];

    for (const order of openOrders) {
      const orderPL = calculateFloatingProfitLoss(
        order.openPrice,
        order.currentPrice || order.openPrice, // Use current price or fallback to open
        order.contractSize || contractSize,
        order.volume,
        order.orderType
      );
      totalFloatingPL += orderPL;
      currentRequiredMargins.push(order.requiredMargin || 0);
    }

    // Calculate current equity
    const currentEquity = calculateEquity(account.balance, totalFloatingPL);

    // Calculate current used margin
    const currentUsedMargin = calculateUsedMargin(currentRequiredMargins);

    // Calculate available balance (free margin)
    const availableBalance = calculateFreeMargin(currentEquity, currentUsedMargin);

    // ✅ CHECK 3: Block new orders if available balance <= 0
    if (availableBalance <= 0) {
      return res.status(400).json({
        message: "Cannot open new orders. Available balance is zero or negative. Please close existing positions or deposit funds.",
        availableBalance: availableBalance,
        equity: currentEquity,
        usedMargin: currentUsedMargin,
      });
    }

    // ✅ CHECK 4: Check if user has enough available balance (free margin) for new order
    // Business rule: if RequiredMargin <= AvailableBalance, the order is allowed to open.
    if (availableBalance < requiredMargin) {
      return res.status(400).json({
        message: `Insufficient available balance. Required: $${requiredMargin.toFixed(
          2
        )}, Available: $${availableBalance.toFixed(2)}`,
        requiredMargin,
        availableBalance,
        equity: currentEquity,
        usedMargin: currentUsedMargin,
      });
    }

    // Note: We intentionally do NOT enforce an additional margin-level safety threshold here anymore.
    // Stop-out / risk management is handled by the account status updater service.
    const newUsedMargin = currentUsedMargin + requiredMargin;

    // Calculate initial floating profit/loss
    const profit = calculateFloatingProfitLoss(
      openPrice,
      currentPrice,
      contractSize,
      volume,
      orderType
    );

    // ✅ FIX: Store order timestamp with millisecond precision for accurate chart matching
    // Use the exact timestamp when the order was created (matches the price fetch time)
    const orderTimestamp = new Date();
    
    // Create the order
    const order = await Order.create({
      userId: req.auth.id,
      orderId: `ORD-${Date.now()}`,
      name: `${user.firstName} ${user.lastName}`,
      symbol,
      orderType,
      volume,
      openPrice,
      currentPrice,
      requiredMargin,
      contractSize,
      leverage,
      stopLoss: stopLoss || undefined,
      takeProfit: takeProfit || undefined,
      profit,
      status: "open",
      date: orderTimestamp, // Store precise timestamp for chart validation
    });

    // ✅ UPDATE: Update account equity (optional, can be calculated on-the-fly)
    const newTotalPL = totalFloatingPL + profit;
    account.equity = calculateEquity(account.balance, newTotalPL);
    await account.save();

    return res.status(201).json({ 
      success: true, 
      order,
      accountStatus: {
        equity: account.equity,
        usedMargin: newUsedMargin,
        availableBalance: availableBalance - requiredMargin,
        marginLevel: (account.equity / newUsedMargin) * 100,
      }
    });
  } catch (err: any) {
    console.error("create order error", err);
    return res.status(500).json({ message: err.message || "Failed to create order" });
  }
});

/**
 * GET /api/orders/my
 * Returns current user's orders with account status
 */
router.get("/my", requireAuth, async (req: AuthedRequest, res) => {
  try {
    if (!req.auth || req.auth.role !== "user") {
      return res.status(403).json({ message: "Forbidden" });
    }
    if (process.env.ALLOW_NO_DB === "true" && mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        orders: [],
        accountStatus: {
          balance: 0,
          equity: 0,
          usedMargin: 0,
          availableBalance: 0,
          maintenanceMargin: 0,
          marginLevel: 0,
          isFrozen: false,
          isLiquidated: false,
          status: "normal",
        },
      });
    }

    // Optional query params
    const status = req.query.status as "open" | "closed" | "pending" | undefined;
    const orderType = req.query.orderType as "Buy" | "Sell" | undefined;

    // Get user's account
    const user = await User.findById(req.auth.id).select("currentAccountId");
    if (!user || !user.currentAccountId) {
      return res.status(404).json({ message: "User account not found" });
    }

    // Build query
    const query: any = { userId: req.auth.id };
    if (status) query.status = status;
    if (orderType) query.orderType = orderType;

    // Get orders
    const orders = await Order.find(query).sort({ createdAt: -1 }).lean();

    // ✅ FIX: Fetch and update current prices for open orders using SAME price feed as charts
    // This ensures order prices match chart prices at any given timestamp
    // NOTE: Closed orders use their saved currentPrice and profit values from when they were closed
    // We only update prices for open orders to avoid overwriting the final values of closed orders
    const openOrders = orders.filter((o: any) => o.status === "open");
    if (openOrders.length > 0) {
      try {
        // Get unique symbols from open orders
        const symbols: string[] = [...new Set(openOrders.map((o: any) => o.symbol as string))];
        
        // ✅ CRITICAL: Use the SAME price feed (fetchBatchPrices) that charts use
        // This ensures order prices and chart prices are synchronized
        const prices = await fetchBatchPrices(symbols);
        
        // Update each order with its current price and recalculate profit
        const updatePromises = openOrders.map(async (order: any) => {
          const latestPrice = prices[order.symbol];
          
          // Only update if we got a valid price (> 0)
          if (latestPrice && latestPrice > 0) {
            // Recalculate profit based on current price
            const profit = calculateFloatingProfitLoss(
              order.openPrice,
              latestPrice,
              order.contractSize || 100000,
              order.volume,
              order.orderType
            );
            
            // ✅ Store timestamp with price update for accurate chart matching
            const updateTime = new Date();
            
            // Update both currentPrice and profit in database
            await Order.updateOne(
              { _id: order._id },
              { 
                $set: { 
                  currentPrice: latestPrice, 
                  profit: profit,
                  updatedAt: updateTime, // Ensure timestamp is updated
                } 
              }
            );
            // Update the order object in memory for immediate use
            order.currentPrice = latestPrice;
            order.profit = profit;
          }
        });
        
        await Promise.all(updatePromises);
      } catch (error) {
        console.error("Error updating order prices in GET /my:", error);
        // Continue with existing prices if update fails
      }
    }

    // Get account for status info
    const account = await Account.findById(user.currentAccountId).lean();

    // Calculate current stats
    let totalFloatingPL = 0;
    const requiredMargins: number[] = [];

    for (const order of openOrders) {
      const orderPL = calculateFloatingProfitLoss(
        order.openPrice,
        order.currentPrice || order.openPrice,
        order.contractSize || 100000,
        order.volume,
        order.orderType
      );
      totalFloatingPL += orderPL;
      requiredMargins.push(order.requiredMargin || 0);
    }

    const equity = account ? calculateEquity(account.balance || 0, totalFloatingPL) : 0;
    const usedMargin = calculateUsedMargin(requiredMargins);
    const availableBalance = calculateFreeMargin(equity, usedMargin);
    const maintenanceMargin = calculateMaintenanceMargin(usedMargin, 0.5);
    const marginLevel = calculateMarginLevel(equity, usedMargin);

    return res.json({
      success: true,
      orders,
      accountStatus: {
        balance: account?.balance || 0,
        equity,
        usedMargin,
        availableBalance,
        maintenanceMargin,
        marginLevel: isFinite(marginLevel) ? marginLevel : 0,
        isFrozen: account?.isFrozen || false,
        isLiquidated: account?.isLiquidated || false,
        status: getAccountStatus(equity, usedMargin, maintenanceMargin),
      },
    });
  } catch (err: any) {
    console.error("fetch orders error", err);
    return res.status(500).json({ message: err.message || "Failed to fetch orders" });
  }
});

/**
 * GET /api/orders/:orderId
 * Returns a specific order by ID
 */
router.get("/:orderId", requireAuth, async (req: AuthedRequest, res) => {
  try {
    if (!req.auth || req.auth.role !== "user") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { orderId } = req.params;
    const order = await Order.findOne({
      orderId,
      userId: req.auth.id,
    }).lean();

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    return res.json({ order });
  } catch (err: any) {
    console.error("fetch order error", err);
    return res.status(500).json({ message: err.message || "Failed to fetch order" });
  }
});

/**
 * GET /api/orders/:orderId/validate
 * Validates an order's price and timestamp against chart data
 */
router.get("/:orderId/validate", requireAuth, async (req: AuthedRequest, res) => {
  try {
    if (!req.auth || req.auth.role !== "user") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { orderId } = req.params;
    const order = await Order.findOne({
      orderId,
      userId: req.auth.id,
    }).lean();

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Import validation function
    const { validateOrderAgainstChart, getValidationInterval } = await import("../utils/orderValidation.js");
    
    // Validate order against chart data
    const validation = await validateOrderAgainstChart(
      order.symbol,
      order.date,
      order.openPrice,
      getValidationInterval(order.symbol)
    );

    return res.json({
      orderId: order.orderId,
      symbol: order.symbol,
      validation,
    });
  } catch (err: any) {
    console.error("validate order error", err);
    return res.status(500).json({ message: err.message || "Failed to validate order" });
  }
});

/**
 * PATCH /api/orders/:orderId/close
 * Body: {
 *   closePrice?: number // Optional, uses currentPrice if not provided
 * }
 * Closes an open order and calculates final profit/loss
 */
router.patch("/:orderId/close", requireAuth, async (req: AuthedRequest, res) => {
  try {
    if (!req.auth || req.auth.role !== "user") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { orderId } = req.params;
    // Body is optional – safely handle missing/empty body
    const { closePrice } = (req.body || {}) as { closePrice?: number };

    const order = await Order.findOne({
      orderId,
      userId: req.auth.id,
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.status === "closed") {
      return res.status(400).json({ message: "Order is already closed" });
    }

    // Use provided closePrice or currentPrice
    const finalPrice = closePrice || order.currentPrice;
    const contractSize = order.contractSize || 100000;

    // Calculate final profit/loss using proper formula
    const finalProfitLoss = calculateProfitLoss(
      order.openPrice,
      finalPrice,
      contractSize,
      order.volume,
      order.orderType
    );

    // ✅ IMPORTANT: Save the final currentPrice and profit values when closing the order
    // These saved values will be used for all order-related data going forward
    // Closed orders should never have their price/profit recalculated
    order.currentPrice = finalPrice;
    order.profit = finalProfitLoss;
    order.status = "closed";

    await order.save();

    // Update account balance with realized profit/loss
    const user = await User.findById(req.auth.id).select("currentAccountId");
    if (user?.currentAccountId) {
      await Account.updateOne(
        { _id: user.currentAccountId, userId: req.auth.id },
        { $inc: { balance: finalProfitLoss } }
      );
    }

    return res.json({ success: true, order });
  } catch (err: any) {
    console.error("close order error", err);
    return res.status(500).json({ message: err.message || "Failed to close order" });
  }
});

export default router;

