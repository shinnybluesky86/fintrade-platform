// src/routes/symbols.ts
import express from "express";
import { requireAdmin } from "../middlewares/auth.js";
import type { AuthedAdminRequest } from "../middlewares/auth.js";
import Symbol from "../models/Symbol.js";

const router = express.Router();

/**
 * GET /api/admin/symbols
 * Query params: category, enabled, search
 * Returns: all symbols with optional filtering
 */
router.get(
  "/symbols",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const {
        category,
        enabled,
        search,
      } = req.query as {
        category?: "Forex" | "Crypto" | "Commodities" | "Indices" | "Stocks";
        enabled?: string;
        search?: string;
      };

      // Build query filter
      const filter: any = {};

      if (category) {
        filter.category = category;
      }

      if (enabled !== undefined) {
        filter.enabled = enabled === "true";
      }

      if (search) {
        filter.$or = [
          { symbol: { $regex: search, $options: "i" } },
          { name: { $regex: search, $options: "i" } },
        ];
      }

      // Fetch symbols
      const symbols = await Symbol.find(filter)
        .sort({ category: 1, symbol: 1 })
        .lean();

      // Transform to match frontend format
      const transformedSymbols = symbols.map((symbol) => ({
        _id: symbol._id.toString(),
        id: symbol._id.toString(),
        symbol: symbol.symbol,
        name: symbol.name,
        category: symbol.category,
        spread: symbol.spread,
        enabled: symbol.enabled,
        minVolume: symbol.minVolume,
        maxVolume: symbol.maxVolume,
        leverage: symbol.leverage,
        contractSize: symbol.contractSize,
      }));

      res.json({
        success: true,
        symbols: transformedSymbols,
        total: transformedSymbols.length,
      });
    } catch (err: any) {
      console.error("Fetch symbols error:", err);
      res.status(500).json({
        success: false,
        message: err.message || "Failed to fetch symbols",
      });
    }
  }
);

/**
 * POST /api/admin/symbols
 * Creates a new symbol
 */
router.post(
  "/symbols",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const {
        symbol,
        name,
        category,
        spread,
        enabled,
        minVolume,
        maxVolume,
        leverage,
        contractSize,
      } = req.body;

      // Validate required fields
      if (!symbol || !name || !category || spread === undefined || minVolume === undefined || maxVolume === undefined || leverage === undefined || contractSize === undefined) {
        return res.status(400).json({
          success: false,
          message: "Missing required fields",
        });
      }

      // Parse and validate numeric values
      const parsedSpread = parseFloat(spread);
      const parsedMinVolume = parseFloat(minVolume);
      const parsedMaxVolume = parseFloat(maxVolume);
      const parsedLeverage = parseInt(leverage);
      // Use parseFloat for contractSize to support decimal values if needed in the future
      const parsedContractSize = parseFloat(contractSize);

      // Validate numeric values
      if (isNaN(parsedSpread) || parsedSpread < 0) {
        return res.status(400).json({
          success: false,
          message: "Spread must be a valid number >= 0",
        });
      }

      if (isNaN(parsedMinVolume) || parsedMinVolume <= 0) {
        return res.status(400).json({
          success: false,
          message: "Min volume must be a valid number > 0",
        });
      }

      if (isNaN(parsedMaxVolume) || parsedMaxVolume <= 0) {
        return res.status(400).json({
          success: false,
          message: "Max volume must be a valid number > 0",
        });
      }

      if (parsedMinVolume >= parsedMaxVolume) {
        return res.status(400).json({
          success: false,
          message: "Min volume must be less than max volume",
        });
      }

      if (isNaN(parsedLeverage) || parsedLeverage < 1) {
        return res.status(400).json({
          success: false,
          message: "Leverage must be a valid number >= 1",
        });
      }

      if (isNaN(parsedContractSize) || parsedContractSize < 1) {
        return res.status(400).json({
          success: false,
          message: "Contract size must be a valid number >= 1",
        });
      }

      // Check if symbol already exists
      const existingSymbol = await Symbol.findOne({ symbol });
      if (existingSymbol) {
        return res.status(400).json({
          success: false,
          message: "Symbol already exists",
        });
      }

      // Create new symbol
      const newSymbol = new Symbol({
        symbol,
        name,
        category,
        spread: parsedSpread,
        enabled: enabled !== undefined ? enabled : true,
        minVolume: parsedMinVolume,
        maxVolume: parsedMaxVolume,
        leverage: parsedLeverage,
        contractSize: parsedContractSize,
      });

      await newSymbol.save();

      res.status(201).json({
        success: true,
        symbol: {
          _id: (newSymbol._id as any).toString(),
          id: (newSymbol._id as any).toString(),
          symbol: newSymbol.symbol,
          name: newSymbol.name,
          category: newSymbol.category,
          spread: newSymbol.spread,
          enabled: newSymbol.enabled,
          minVolume: newSymbol.minVolume,
          maxVolume: newSymbol.maxVolume,
          leverage: newSymbol.leverage,
          contractSize: newSymbol.contractSize,
        },
      });
    } catch (err: any) {
      console.error("Create symbol error:", err);
      res.status(500).json({
        success: false,
        message: err.message || "Failed to create symbol",
      });
    }
  }
);

/**
 * PUT /api/admin/symbols/:id
 * Updates an existing symbol
 */
router.put(
  "/symbols/:id",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const { id } = req.params;
      const {
        symbol,
        name,
        category,
        spread,
        enabled,
        minVolume,
        maxVolume,
        leverage,
        contractSize,
      } = req.body;

      // Find the symbol
      const existingSymbol = await Symbol.findById(id);
      if (!existingSymbol) {
        return res.status(404).json({
          success: false,
          message: "Symbol not found",
        });
      }

      // Check if symbol is being changed and if new symbol already exists
      if (symbol && symbol !== existingSymbol.symbol) {
        const duplicateSymbol = await Symbol.findOne({ symbol });
        if (duplicateSymbol) {
          return res.status(400).json({
            success: false,
            message: "Symbol already exists",
          });
        }
      }

      // Parse and validate numeric values if provided
      let parsedMinVolume = existingSymbol.minVolume;
      let parsedMaxVolume = existingSymbol.maxVolume;

      if (minVolume !== undefined) {
        parsedMinVolume = parseFloat(minVolume);
        if (isNaN(parsedMinVolume) || parsedMinVolume <= 0) {
          return res.status(400).json({
            success: false,
            message: "Min volume must be a valid number > 0",
          });
        }
      }

      if (maxVolume !== undefined) {
        parsedMaxVolume = parseFloat(maxVolume);
        if (isNaN(parsedMaxVolume) || parsedMaxVolume <= 0) {
          return res.status(400).json({
            success: false,
            message: "Max volume must be a valid number > 0",
          });
        }
      }

      // Validate minVolume < maxVolume (check both old and new values)
      const finalMinVolume = minVolume !== undefined ? parsedMinVolume : existingSymbol.minVolume;
      const finalMaxVolume = maxVolume !== undefined ? parsedMaxVolume : existingSymbol.maxVolume;

      if (finalMinVolume >= finalMaxVolume) {
        return res.status(400).json({
          success: false,
          message: "Min volume must be less than max volume",
        });
      }

      if (spread !== undefined) {
        const parsedSpread = parseFloat(spread);
        if (isNaN(parsedSpread) || parsedSpread < 0) {
          return res.status(400).json({
            success: false,
            message: "Spread must be a valid number >= 0",
          });
        }
        existingSymbol.spread = parsedSpread;
      }

      if (leverage !== undefined) {
        const parsedLeverage = parseInt(leverage);
        if (isNaN(parsedLeverage) || parsedLeverage < 1) {
          return res.status(400).json({
            success: false,
            message: "Leverage must be a valid number >= 1",
          });
        }
        existingSymbol.leverage = parsedLeverage;
      }

      if (contractSize !== undefined) {
        // Use parseFloat to support decimal values if needed in the future
        const parsedContractSize = parseFloat(contractSize);
        if (isNaN(parsedContractSize) || parsedContractSize < 1) {
          return res.status(400).json({
            success: false,
            message: "Contract size must be a valid number >= 1",
          });
        }
        existingSymbol.contractSize = parsedContractSize;
      }

      // Update fields
      if (symbol !== undefined) existingSymbol.symbol = symbol;
      if (name !== undefined) existingSymbol.name = name;
      if (category !== undefined) existingSymbol.category = category;
      if (enabled !== undefined) existingSymbol.enabled = enabled;
      if (minVolume !== undefined) existingSymbol.minVolume = parsedMinVolume;
      if (maxVolume !== undefined) existingSymbol.maxVolume = parsedMaxVolume;

      await existingSymbol.save();

      res.json({
        success: true,
        symbol: {
          _id: (existingSymbol._id as any).toString(),
          id: (existingSymbol._id as any).toString(),
          symbol: existingSymbol.symbol,
          name: existingSymbol.name,
          category: existingSymbol.category,
          spread: existingSymbol.spread,
          enabled: existingSymbol.enabled,
          minVolume: existingSymbol.minVolume,
          maxVolume: existingSymbol.maxVolume,
          leverage: existingSymbol.leverage,
          contractSize: existingSymbol.contractSize,
        },
      });
    } catch (err: any) {
      console.error("Update symbol error:", err);
      res.status(500).json({
        success: false,
        message: err.message || "Failed to update symbol",
      });
    }
  }
);

/**
 * DELETE /api/admin/symbols/:id
 * Deletes a symbol
 */
router.delete(
  "/symbols/:id",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const { id } = req.params;

      const symbol = await Symbol.findByIdAndDelete(id);
      if (!symbol) {
        return res.status(404).json({
          success: false,
          message: "Symbol not found",
        });
      }

      res.json({
        success: true,
        message: "Symbol deleted successfully",
      });
    } catch (err: any) {
      console.error("Delete symbol error:", err);
      res.status(500).json({
        success: false,
        message: err.message || "Failed to delete symbol",
      });
    }
  }
);

/**
 * PATCH /api/admin/symbols/:id/toggle
 * Toggles the enabled status of a symbol
 */
router.patch(
  "/symbols/:id/toggle",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const { id } = req.params;

      const symbol = await Symbol.findById(id);
      if (!symbol) {
        return res.status(404).json({
          success: false,
          message: "Symbol not found",
        });
      }

      symbol.enabled = !symbol.enabled;
      await symbol.save();

      res.json({
        success: true,
        symbol: {
          _id: (symbol._id as any).toString(),
          id: (symbol._id as any).toString(),
          symbol: symbol.symbol,
          name: symbol.name,
          category: symbol.category,
          spread: symbol.spread,
          enabled: symbol.enabled,
          minVolume: symbol.minVolume,
          maxVolume: symbol.maxVolume,
          leverage: symbol.leverage,
          contractSize: symbol.contractSize,
        },
      });
    } catch (err: any) {
      console.error("Toggle symbol error:", err);
      res.status(500).json({
        success: false,
        message: err.message || "Failed to toggle symbol",
      });
    }
  }
);

export default router;

