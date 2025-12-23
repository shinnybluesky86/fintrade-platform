/**
 * Trading Calculation Utilities
 * Implements all trading calculation rules for the platform
 */

// Trading Constants
export const STOP_OUT_LEVEL = 10; // 10% margin level triggers stop-out
export const MARGIN_SAFETY_THRESHOLD = 120; // 120% minimum margin level for new orders

export interface TradingParams {
  volume: number; // Lot size
  price: number; // Entry or current price
  contractSize: number; // Contract size (default 100000 for forex)
  leverage: number; // Leverage ratio (e.g., 400 for 1:400)
  entryPrice?: number; // Entry price for P/L calculations
  currentPrice?: number; // Current price for P/L calculations
  closePrice?: number; // Close price for manual close
  profitTarget?: number; // Profit target in currency
  lossAllowed?: number; // Loss allowed in currency
}

/**
 * 3. Required Margin (Initial Margin)
 * RequiredMargin = (Volume * ContractSize * Price) / Leverage
 * 
 * Example:
 * - Volume: 2 lots
 * - ContractSize: 100,000 (1 lot = 100,000 units)
 * - Price: 1.33
 * - Leverage: 400 (1:400)
 * 
 * Calculation:
 * PositionValue = 2 * 100,000 * 1.33 = 266,000
 * RequiredMargin = 266,000 / 400 = $665
 */
export function calculateRequiredMargin(
  volume: number,
  price: number,
  contractSize: number,
  leverage: number
): number {
  // Validate inputs
  if (volume <= 0 || price <= 0 || contractSize <= 0 || leverage <= 0) {
    console.error(`[calculateRequiredMargin] Invalid inputs: volume=${volume}, price=${price}, contractSize=${contractSize}, leverage=${leverage}`);
    return 0;
  }
  
  const positionValue = volume * contractSize * price;
  const requiredMargin = positionValue / leverage;
  
  // ✅ DEBUG: Log calculation for troubleshooting
  if (requiredMargin > 10000) {
    console.warn(`[calculateRequiredMargin] High required margin detected: ${requiredMargin} for volume=${volume}, price=${price}, contractSize=${contractSize}, leverage=${leverage}`);
  }
  
  return requiredMargin;
}

/**
 * 2. Equity
 * Equity = Balance + FloatingProfitLoss
 */
export function calculateEquity(
  balance: number,
  floatingProfitLoss: number
): number {
  return balance + floatingProfitLoss;
}

/**
 * 4. Used Margin
 * UsedMargin = sum(RequiredMargin of all open positions)
 */
export function calculateUsedMargin(requiredMargins: number[]): number {
  return requiredMargins.reduce((sum, margin) => sum + margin, 0);
}

/**
 * 5. Free Margin
 * FreeMargin = Equity - UsedMargin
 */
export function calculateFreeMargin(equity: number, usedMargin: number): number {
  return equity - usedMargin;
}

/**
 * 6. Margin Level
 * MarginLevel = (Equity / UsedMargin) * 100
 */
export function calculateMarginLevel(equity: number, usedMargin: number): number {
  if (usedMargin === 0) return Number.POSITIVE_INFINITY;
  return (equity / usedMargin) * 100;
}

/**
 * 7. Minimum Amount (Contract Size Minimum Trade Rule)
 * MinimumPositionValue = MinimumAmount * Price
 */
export function calculateMinimumPositionValue(
  minimumAmount: number,
  price: number
): number {
  return minimumAmount * price;
}

/**
 * 8. Leverage Formula
 * Leverage = PositionValue / MarginRequired
 */
export function calculateLeverage(
  positionValue: number,
  marginRequired: number
): number {
  if (marginRequired === 0) return 0;
  return positionValue / marginRequired;
}

/**
 * 9. Take Profit (TP)
 * Buy: TP = EntryPrice + (ProfitTarget / (ContractSize * Volume))
 * Sell: TP = EntryPrice - (ProfitTarget / (ContractSize * Volume))
 */
export function calculateTakeProfit(
  entryPrice: number,
  profitTarget: number,
  contractSize: number,
  volume: number,
  orderType: "Buy" | "Sell"
): number {
  const divisor = contractSize * volume;
  if (divisor === 0) return entryPrice;
  
  const priceChange = profitTarget / divisor;
  
  if (orderType === "Buy") {
    return entryPrice + priceChange;
  } else {
    // Sell
    return entryPrice - priceChange;
  }
}

/**
 * 10. Stop Loss (SL)
 * Buy: SL = EntryPrice - (LossAllowed / (ContractSize * Volume))
 * Sell: SL = EntryPrice + (LossAllowed / (ContractSize * Volume))
 */
export function calculateStopLoss(
  entryPrice: number,
  lossAllowed: number,
  contractSize: number,
  volume: number,
  orderType: "Buy" | "Sell"
): number {
  const divisor = contractSize * volume;
  if (divisor === 0) return entryPrice;
  
  const priceChange = lossAllowed / divisor;
  
  if (orderType === "Buy") {
    return entryPrice - priceChange;
  } else {
    // Sell
    return entryPrice + priceChange;
  }
}

/**
 * 11. Close at Specific Price (Manual Close P/L)
 * Buy: ProfitLoss = (ClosePrice - EntryPrice) * ContractSize * Volume
 * Sell: ProfitLoss = (EntryPrice - ClosePrice) * ContractSize * Volume
 */
export function calculateProfitLoss(
  entryPrice: number,
  closePrice: number,
  contractSize: number,
  volume: number,
  orderType: "Buy" | "Sell"
): number {
  if (orderType === "Buy") {
    return (closePrice - entryPrice) * contractSize * volume;
  } else {
    // Sell
    return (entryPrice - closePrice) * contractSize * volume;
  }
}

/**
 * Calculate floating profit/loss for an open position
 * Uses currentPrice instead of closePrice
 */
export function calculateFloatingProfitLoss(
  entryPrice: number,
  currentPrice: number,
  contractSize: number,
  volume: number,
  orderType: "Buy" | "Sell"
): number {
  return calculateProfitLoss(entryPrice, currentPrice, contractSize, volume, orderType);
}

/**
 * Parse leverage string (e.g., "1:400") to number (400)
 */
export function parseLeverage(leverageString: string): number {
  const match = leverageString.match(/1:(\d+)/);
  if (match && match[1]) {
    return Number.parseInt(match[1], 10);
  }
  // Fallback: try to parse as number
  const num = Number.parseInt(leverageString, 10);
  return isNaN(num) ? 400 : num; // Default to 1:400 if parsing fails
}

/**
 * Calculate position value
 * PositionValue = Volume * ContractSize * Price
 */
export function calculatePositionValue(
  volume: number,
  contractSize: number,
  price: number
): number {
  return volume * contractSize * price;
}

/**
 * Calculate Maintenance Margin
 * MaintenanceMargin = UsedMargin × MaintenanceMarginPercentage
 */
export function calculateMaintenanceMargin(
  usedMargin: number,
  maintenanceMarginPercentage = 0.5 // 50% default
): number {
  return usedMargin * maintenanceMarginPercentage;
}

/**
 * Check if account should be frozen
 * Account freezes when: Equity < UsedMargin (Margin Level < 100%)
 */
export function shouldFreezeAccount(
  equity: number,
  usedMargin: number
): boolean {
  if (usedMargin === 0) return false; // No open positions, no freeze
  return equity < usedMargin; // Margin Level < 100%
}

/**
 * Check if account should be liquidated
 * Account liquidates when: Equity < MaintenanceMargin (Margin Level < 50%)
 */
export function shouldLiquidateAccount(
  equity: number,
  maintenanceMargin: number
): boolean {
  return equity < maintenanceMargin;
}

/**
 * Check if account should trigger stop-out
 * Stop-out triggers when: Margin Level ≤ Stop-Out Level (10%)
 * Formula: Margin Level = (Equity / Used Margin) × 100
 * 
 * @param equity - Current account equity
 * @param usedMargin - Total used margin from all open positions
 * @param stopOutLevel - Stop-out level percentage (default: 10% via STOP_OUT_LEVEL constant)
 * @returns true if stop-out should be triggered
 */
export function shouldTriggerStopOut(
  equity: number,
  usedMargin: number,
  stopOutLevel: number = STOP_OUT_LEVEL
): boolean {
  // If no open positions (usedMargin = 0), margin level is infinite, so no stop-out
  if (usedMargin === 0) return false;
  
  // Calculate margin level
  const marginLevel = (equity / usedMargin) * 100;
  
  // Trigger stop-out if margin level is at or below the stop-out level
  return marginLevel <= stopOutLevel;
}

/**
 * Get account status based on margin level
 */
export function getAccountStatus(
  equity: number,
  usedMargin: number,
  maintenanceMargin: number
): "normal" | "frozen" | "liquidated" {
  if (shouldLiquidateAccount(equity, maintenanceMargin)) {
    return "liquidated";
  }
  if (shouldFreezeAccount(equity, usedMargin)) {
    return "frozen";
  }
  return "normal";
}

