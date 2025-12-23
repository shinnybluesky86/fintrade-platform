// src/routes/orders.ts
import express from "express";
import axios from "axios";
import { requireAdmin } from "../middlewares/auth.js";
import type { AuthedAdminRequest } from "../middlewares/auth.js";
import Order from "../models/Order.js";
import User from "../models/User.js";

const router = express.Router();

/**
 * Fetch latest prices for symbols from main backend
 */
async function fetchBatchPrices(symbols: string[]): Promise<Record<string, number>> {
  if (symbols.length === 0) return {};
  
  try {
    // Call main backend's price endpoint
    const mainBackendUrl = process.env.MAIN_BACKEND_URL || "http://localhost:5000";
    const response = await axios.get(`${mainBackendUrl}/api/market/prices`, {
      params: { symbols: symbols.join(",") },
      timeout: 10000,
    });
    
    if (response.data && response.data.prices) {
      const prices: Record<string, number> = {};
      Object.keys(response.data.prices).forEach((symbol) => {
        const priceData = response.data.prices[symbol];
        if (priceData && priceData.price && priceData.price > 0) {
          prices[symbol] = priceData.price;
        }
      });
      return prices;
    }
    return {};
  } catch (error: any) {
    console.error("Error fetching prices from main backend:", error.message);
    return {};
  }
}

/**
 * Calculate floating profit/loss for an order
 */
function calculateFloatingProfitLoss(
  entryPrice: number,
  currentPrice: number,
  contractSize: number,
  volume: number,
  orderType: "Buy" | "Sell"
): number {
  if (orderType === "Buy") {
    return (currentPrice - entryPrice) * contractSize * volume;
  } else {
    // Sell
    return (entryPrice - currentPrice) * contractSize * volume;
  }
}

/**
 * GET /api/admin/orders
 * Query params: status (open|closed|pending), orderType (Buy|Sell), page, pageSize
 * Returns: orders with user information populated
 * For open orders, updates prices and profit/loss in real-time
 * 
 * ✅ Super admins see ALL orders (no filtering by agent/user assignment)
 * Other admin roles also see all orders currently (can be filtered by agent in future if needed)
 */
router.get(
  "/orders",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const {
        status,
        orderType,
        page = 1,
        pageSize = 50,
      } = req.query as {
        status?: "open" | "closed" | "pending";
        orderType?: "Buy" | "Sell";
        page?: string;
        pageSize?: string;
      };

      // Get admin role to determine access level
      const adminRole = req.auth?.role;
      const isSuperAdmin = adminRole === "superadmin";

      console.log(`[Orders API] Request from ${adminRole} (superadmin: ${isSuperAdmin})`, {
        status,
        orderType,
        page,
        pageSize,
      });

      // Build query filter
      // ✅ Super admins see ALL orders regardless of user agent assignment
      const filter: any = {};
      
      if (status) {
        filter.status = status;
      }
      
      if (orderType) {
        filter.orderType = orderType;
      }

      console.log(`[Orders API] Query filter:`, filter);

      // Note: Currently all admins see all orders
      // ✅ Super admins explicitly see ALL orders (no filtering)
      // Future enhancement: Non-superadmin roles could filter by agent assignment if needed

      // Pagination
      const pageNum = parseInt(String(page || 1)) || 1;
      const limit = parseInt(String(pageSize || 1000)) || 1000; // Default to 1000 for admin view
      const skip = (pageNum - 1) * limit;

      // Build query with optional pagination
      let query = Order.find(filter)
        .populate({
          path: "userId",
          select: "firstName lastName email",
          // Don't fail if user doesn't exist
          options: { lean: true }
        })
        .sort({ createdAt: -1 });
      
      if (skip !== undefined) {
        query = query.skip(skip);
      }
      if (limit !== undefined) {
        query = query.limit(limit);
      }

      // Fetch orders with user information
      const orders = await query.lean();
      
      console.log(`[Orders API] Found ${orders.length} orders matching filter`);
      
      // Log sample order structure for debugging
      if (orders.length > 0 && orders[0]) {
        const sampleOrder = orders[0];
        console.log(`[Orders API] Sample order:`, {
          _id: sampleOrder._id,
          orderId: sampleOrder.orderId,
          status: sampleOrder.status,
          symbol: sampleOrder.symbol,
          userId: sampleOrder.userId,
          hasUserData: !!sampleOrder.userId,
        });
      }

      // ✅ UPDATE: For open orders, fetch latest prices and update profit/loss
      if (status === "open") {
        const openOrders = orders.filter((o: any) => o.status === "open");
        if (openOrders.length > 0) {
          // Get unique symbols from open orders
          const symbols = [...new Set(openOrders.map((o: any) => o.symbol))];
          
          // Fetch latest prices
          const prices = await fetchBatchPrices(symbols);
          
          // Update each open order with latest price and recalculate profit
          const updatePromises = openOrders.map(async (order: any) => {
            const latestPrice = prices[order.symbol];
            
            if (latestPrice && latestPrice > 0) {
              const contractSize = order.contractSize || 100000;
              const profit = calculateFloatingProfitLoss(
                order.openPrice,
                latestPrice,
                contractSize,
                order.volume,
                order.orderType
              );
              
              // Update order in database
              await Order.updateOne(
                { _id: order._id },
                { $set: { currentPrice: latestPrice, profit: profit } }
              );
              
              // Update order object for response
              order.currentPrice = latestPrice;
              order.profit = profit;
            }
          });
          
          await Promise.all(updatePromises);
        }
      }

      // Get total count for pagination
      const total = await Order.countDocuments(filter);
      
      console.log(`[Orders API] Total orders in database: ${total}`);

      // Transform orders to match frontend format
      const transformedOrders = orders.map((order: any) => {
        const user = order.userId;
        const name = user
          ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
          : "Unknown User";

        const baseOrder = {
          _id: order._id.toString(),
          id: order._id.toString(),
          orderId: order.orderId,
          name,
          symbol: order.symbol,
          orderType: order.orderType,
          volume: order.volume,
          openPrice: order.openPrice,
          currentPrice: order.currentPrice,
          requiredMargin: order.requiredMargin,
          contractSize: order.contractSize || 100000,
          stopLoss: order.stopLoss || null,
          takeProfit: order.takeProfit || null,
          profit: order.profit || 0,
          status: order.status === "open" ? "Open" : order.status === "closed" ? "Closed" : "Pending",
          createdAt: order.createdAt || order.date,
          accountId: user?._id?.toString() || "",
        };

        // Add closed order specific fields
        if (order.status === "closed") {
          return {
            ...baseOrder,
            closePrice: order.currentPrice, // Use currentPrice as closePrice for closed orders
            closedAt: order.updatedAt || order.createdAt || order.date,
            openedAt: order.createdAt || order.date,
            closedType: "Closed" as const, // Default to "Closed", could be enhanced later
          };
        }

        return baseOrder;
      });

      console.log(`[Orders API] Returning ${transformedOrders.length} transformed orders`);
      
      res.json({
        success: true,
        orders: transformedOrders,
        total,
        page: pageNum,
        pageSize: limit,
      });
    } catch (err: any) {
      console.error("[Orders API] Fetch orders error:", err);
      console.error("[Orders API] Error stack:", err.stack);
      res.status(500).json({ message: err.message || "Server error" });
    }
  }
);

export default router;

