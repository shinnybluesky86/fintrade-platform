import mongoose from "mongoose";
import Order from "../models/Order.js";
import Account from "../models/Account.js";
import User from "../models/User.js";
import {
  calculateEquity,
  calculateUsedMargin,
  calculateMaintenanceMargin,
  calculateFloatingProfitLoss,
  getAccountStatus,
  calculateProfitLoss,
  calculateMarginLevel,
  shouldTriggerStopOut,
  STOP_OUT_LEVEL,
} from "../utils/tradingcalculations.js";
import { fetchBatchPrices } from "./dataProxy.js";

/**
 * Update current prices for all open orders
 * Fetches latest market prices and updates order.currentPrice and profit in database
 */
async function updateOrderPrices(openOrders: any[]): Promise<void> {
  if (openOrders.length === 0) return;

  // Get unique symbols from open orders
  const symbols = [...new Set(openOrders.map((o) => o.symbol))];
  
  try {
    // Fetch latest prices for all symbols in batch
    const prices = await fetchBatchPrices(symbols);
    
    // Update each order with its current price and recalculate profit
    const updatePromises = openOrders.map(async (order) => {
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
        
        // Update both currentPrice and profit in database
        await Order.updateOne(
          { _id: order._id },
          { $set: { currentPrice: latestPrice, profit: profit } }
        );
        return latestPrice;
      }
      
      // Return existing price if update failed
      return order.currentPrice || order.openPrice;
    });
    
    await Promise.all(updatePromises);
  } catch (error) {
    console.error("Error updating order prices:", error);
    // Continue with existing prices if update fails
  }
}

/**
 * Update account status for a specific user
 */
export async function updateAccountStatus(userId: string, accountId: string): Promise<void> {
  const account = await Account.findOne({ _id: accountId, userId });
  if (!account) return;

  // Get all open orders
  const openOrders = await Order.find({
    userId,
    status: "open",
  }).lean();

  // ✅ UPDATE: Fetch and update current prices for all open orders
  await updateOrderPrices(openOrders);

  // Reload orders with updated prices
  const updatedOrders = await Order.find({
    userId,
    status: "open",
  }).lean();

  // Calculate total floating P/L
  let totalFloatingPL = 0;
  const requiredMargins: number[] = [];

  for (const order of updatedOrders) {
    const latestPrice = order.currentPrice || order.openPrice;
    
    // Use the profit that was already calculated and saved in updateOrderPrices
    // If profit wasn't updated (e.g., price fetch failed), recalculate it
    const orderPL = order.profit !== undefined && order.profit !== null
      ? order.profit
      : calculateFloatingProfitLoss(
          order.openPrice,
          latestPrice,
          order.contractSize || 100000,
          order.volume,
          order.orderType
        );
    totalFloatingPL += orderPL;
    requiredMargins.push(order.requiredMargin || 0);
  }

  // Calculate equity
  const equity = calculateEquity(account.balance, totalFloatingPL);
  account.equity = equity;

  // Calculate used margin
  const usedMargin = calculateUsedMargin(requiredMargins);
  const maintenanceMargin = calculateMaintenanceMargin(usedMargin, 0.5);

  // ✅ PRIORITY CHECK: Stop-Out Mechanism (10% Margin Level)
  // This is the most critical check - it closes ALL trades when margin level ≤ 10%
  const shouldStopOut = shouldTriggerStopOut(equity, usedMargin, STOP_OUT_LEVEL);
  const marginLevel = calculateMarginLevel(equity, usedMargin);

  if (shouldStopOut && updatedOrders.length > 0) {
    console.log(`🚨 STOP-OUT TRIGGERED for account ${account.accountId}: Margin Level = ${marginLevel.toFixed(2)}% (≤ ${STOP_OUT_LEVEL}%)`);
    console.log(`   Equity: $${equity.toFixed(2)}, Used Margin: $${usedMargin.toFixed(2)}, Open P/L: $${totalFloatingPL.toFixed(2)}`);
    
    // ✅ MT4/MT5 LOGIC: Close largest losing positions first
    // Sort orders by profit (ascending - most negative first)
    const ordersWithPL = updatedOrders.map(order => {
      const latestPrice = order.currentPrice || order.openPrice;
      const orderPL = order.profit !== undefined && order.profit !== null
        ? order.profit
        : calculateFloatingProfitLoss(
            order.openPrice,
            latestPrice,
            order.contractSize || 100000,
            order.volume,
            order.orderType
          );
      return { order, pl: orderPL };
    });
    
    // Sort by profit ascending (most negative/losing first)
    ordersWithPL.sort((a, b) => a.pl - b.pl);
    
    // Close positions starting with largest losses until margin level is above stop-out threshold
    let remainingEquity = equity;
    let remainingUsedMargin = usedMargin;
    let totalRealizedPL = 0;
    const ordersToClose: typeof updatedOrders = [];
    
    for (const { order, pl } of ordersWithPL) {
      // Calculate margin level after closing this position
      const orderMargin = order.requiredMargin || 0;
      const newEquity = remainingEquity - pl; // Subtract loss (or add profit)
      const newUsedMargin = remainingUsedMargin - orderMargin;
      const newMarginLevel = newUsedMargin > 0 ? (newEquity / newUsedMargin) * 100 : Number.POSITIVE_INFINITY;
      
      // Close this position
      ordersToClose.push(order);
      remainingEquity = newEquity;
      remainingUsedMargin = newUsedMargin;
      totalRealizedPL += pl;
      
      // If margin level is now above stop-out threshold, we can stop closing
      // However, MT4/MT5 typically closes ALL positions at stop-out, so we continue
      // But we'll check if we've closed enough to recover
      if (newMarginLevel > STOP_OUT_LEVEL && remainingUsedMargin === 0) {
        // All positions closed and margin level recovered
        break;
      }
    }
    
    // Close the selected orders (largest losses first)
    for (const order of ordersToClose) {
      const latestPrice = order.currentPrice || order.openPrice;
      const finalPL = calculateProfitLoss(
        order.openPrice,
        latestPrice,
        order.contractSize || 100000,
        order.volume,
        order.orderType
      );
      
      // ✅ IMPORTANT: Save the final currentPrice and profit values when closing the order
      await Order.updateOne(
        { _id: order._id },
        {
          $set: {
            currentPrice: latestPrice,
            profit: finalPL,
            status: "closed",
          },
        }
      );
    }

    // Update account balance with realized P/L from closed trades
    account.balance += totalRealizedPL;
    
    // After stop-out:
    // - Open P&L = remaining open positions (if any)
    // - Used Margin = remaining open positions (if any)
    // - Equity = Balance + remaining floating P/L
    const remainingOpenOrders = updatedOrders.filter(o => !ordersToClose.some(c => c._id.toString() === o._id.toString()));
    if (remainingOpenOrders.length === 0) {
      // All positions closed
      account.equity = account.balance;
    } else {
      // Some positions remain - recalculate equity
      let remainingFloatingPL = 0;
      for (const order of remainingOpenOrders) {
        const latestPrice = order.currentPrice || order.openPrice;
        const orderPL = calculateFloatingProfitLoss(
          order.openPrice,
          latestPrice,
          order.contractSize || 100000,
          order.volume,
          order.orderType
        );
        remainingFloatingPL += orderPL;
      }
      account.equity = calculateEquity(account.balance, remainingFloatingPL);
    }
    
    // Mark account as liquidated only if all positions are closed
    if (remainingOpenOrders.length === 0) {
      if (!account.isLiquidated) {
        account.isLiquidated = true;
        account.liquidatedAt = new Date();
      }
      
      // Unfreeze account if it was frozen (no longer needed since all trades are closed)
      if (account.isFrozen) {
        account.isFrozen = false;
        account.frozenAt = undefined;
      }
    }
    
    console.log(`✅ Stop-out completed: ${ordersToClose.length} trades closed (largest losses first). New Balance: $${account.balance.toFixed(2)}, Remaining Open: ${remainingOpenOrders.length}`);
    
    await account.save();
    return; // Exit early - stop-out takes precedence over other status checks
  }

  // Check account status (for freezing/unfreezing, but not liquidation since stop-out handles it)
  const status = getAccountStatus(equity, usedMargin, maintenanceMargin);

  // Update account status (only if stop-out didn't trigger)
  if (status === "liquidated" && !account.isLiquidated) {
    // LIQUIDATE: Close all open orders (fallback - should rarely trigger if stop-out works correctly)
    account.isLiquidated = true;
    account.liquidatedAt = new Date();
    
    // Close all open orders
    for (const order of updatedOrders) {
      const latestPrice = order.currentPrice || order.openPrice;
      const finalPL = calculateProfitLoss(
        order.openPrice,
        latestPrice,
        order.contractSize || 100000,
        order.volume,
        order.orderType
      );
      
      // ✅ IMPORTANT: Save the final currentPrice and profit values when closing the order
      // These saved values will be used for all order-related data going forward
      // Closed orders should never have their price/profit recalculated
      await Order.updateOne(
        { _id: order._id },
        {
          $set: {
            currentPrice: latestPrice,
            profit: finalPL,
            status: "closed",
          },
        }
      );
    }

    // Update account balance with final P/L
    account.balance += totalFloatingPL;
    account.equity = account.balance; // After liquidation, equity = balance

  } else if (status === "frozen" && !account.isFrozen) {
    // FREEZE: Prevent new trades
    account.isFrozen = true;
    account.frozenAt = new Date();

  } else if (status === "normal" && account.isFrozen) {
    // UNFREEZE: Account recovered
    account.isFrozen = false;
    account.frozenAt = undefined;
  }

  await account.save();
}

/**
 * Background job to update account status for all users
 * Should run every 5-10 seconds
 */
export async function updateAllAccountStatuses(): Promise<void> {
  try {
    if (process.env.ALLOW_NO_DB === "true" && mongoose.connection.readyState !== 1) {
      return;
    }
    // Get all users with open orders
    const usersWithOpenOrders = await Order.distinct("userId", { status: "open" });

    for (const userId of usersWithOpenOrders) {
      const user = await User.findById(userId).select("currentAccountId");
      if (!user || !user.currentAccountId) continue;

      await updateAccountStatus(userId.toString(), user.currentAccountId.toString());
    }
  } catch (error) {
    console.error("Error updating account statuses:", error);
  }
}

