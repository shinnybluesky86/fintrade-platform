import type React from "react";
import { useState, useEffect } from "react";
import { symbolsGroups } from "../../config/symbols";
import { orderAPI, marketAPI, type CreateOrderData, type SymbolDetails } from "@/services/api";

interface RightPanelProps {
  buyPrice?: string | null;
  sellPrice?: string | null;
  selectedSymbol?: string;
  isDark?: boolean;
  onBuyClick?: () => void | Promise<void>;
  onSellClick?: () => void | Promise<void>;
  onPanelOpen?: () => void;
}

const CYAN = "#1CD4F2";

// Helper function to get symbol display info (fallback to static config if DB data not available)
const getSymbolDisplayInfo = (symbolName: string, dbSymbol?: SymbolDetails | null) => {
  // Use database data if available
  if (dbSymbol) {
    return {
      displayName: dbSymbol.name,
      symbolCode: `#${dbSymbol.name}`
    };
  }
  
  // Fallback to static config
  const allSymbols = symbolsGroups.flatMap(group => group.symbols);
  const symbol = allSymbols.find(s => s.name === symbolName);
  
  if (symbol) {
    return {
      displayName: symbol.displayName,
      symbolCode: `#${symbol.displayName}`
    };
  }
  
  // Final fallback
  const cleanName = symbolName.split('/')[0] || symbolName;
  return {
    displayName: cleanName,
    symbolCode: `#${symbolName.replace('/', '')}`
  };
};

// Dark theme tokens
const BORDER_DARK = "rgba(255,255,255,0.12)";
const TILE_DARK = "#0B1220";
const PANEL_BTN_BG_DARK = "#182432";
const BTN_EDGE_BG_DARK = "#101824";
const INPUT_BG_DARK = "#0E1626";

// Light theme tokens
const BORDER_LIGHT = "rgba(0,0,0,0.12)";
const TILE_LIGHT = "#FFFFFF";
const PANEL_BTN_BG_LIGHT = "#F1F5F9";
const BTN_EDGE_BG_LIGHT = "#E5E7EB";
const INPUT_BG_LIGHT = "#F8FAFC";

const Bullet = ({ className = "" }) => (
  <span className={`inline-block h-2 w-2 rounded-full ${className}`} />
);

const Row = ({
  label,
  value,
  bulletClass = "bg-white/50",
  borderColor,
  tileBg,
  textMain,
  textValue,
}: {
  label: string;
  value: string;
  bulletClass?: string;
  borderColor: string;
  tileBg: string;
  textMain: string;
  textValue: string;
}) => (
  <div
    className="h-8 px-2 rounded flex items-center justify-between text-[12px]"
    style={{ background: tileBg, border: `1px solid ${borderColor}` }}
  >
    <span className={`flex items-center gap-2 ${textMain}`}>
      <Bullet className={bulletClass} />
      {label}
    </span>
    <span className={textValue}>{value}</span>
  </div>
);

const RightPanel: React.FC<RightPanelProps> = ({
  buyPrice,
  sellPrice,
  selectedSymbol = "EUR/USD",
  isDark = true,
  onBuyClick,
  onSellClick,
  onPanelOpen,
}) => {
  console.log("buyprice", buyPrice);
  console.log("sellprice", sellPrice);
  console.log("selectedSymbol", selectedSymbol);
  const [isBuyLoading, setIsBuyLoading] = useState(false);
  const [isSellLoading, setIsSellLoading] = useState(false);
  const [volume, setVolume] = useState<number>(0.01);
  
  // Close At Profit state
  const [enableCloseAtProfit, setEnableCloseAtProfit] = useState(false);
  const [closeAtProfitRate, setCloseAtProfitRate] = useState<string>("");
  const [closeAtProfitAmount, setCloseAtProfitAmount] = useState<string>("");
  
  // Close At Loss state
  const [enableCloseAtLoss, setEnableCloseAtLoss] = useState(false);
  const [closeAtLossRate, setCloseAtLossRate] = useState<string>("");
  const [closeAtLossAmount, setCloseAtLossAmount] = useState<string>("");
  
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [symbolDetails, setSymbolDetails] = useState<SymbolDetails | null>(null);
  const [isLoadingSymbolDetails, setIsLoadingSymbolDetails] = useState(false);

  // Fetch symbol details from database when symbol changes
  useEffect(() => {
    if (!selectedSymbol) {
      setSymbolDetails(null);
      return;
    }

    const fetchSymbolDetails = async () => {
      try {
        setIsLoadingSymbolDetails(true);
        console.log("🔍 Fetching symbol details for:", selectedSymbol);
        const details = await marketAPI.getSymbolDetails(selectedSymbol);
        console.log("✅ Symbol details fetched:", details);
        setSymbolDetails(details);
        // Set initial volume to minVolume from database if available
        if (details.minVolume && details.minVolume > 0) {
          setVolume(details.minVolume);
        }
      } catch (error: any) {
        console.error("❌ Failed to fetch symbol details:", error);
        console.error("❌ Error details:", {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
          url: error.config?.url,
        });
        setSymbolDetails(null);
      } finally {
        setIsLoadingSymbolDetails(false);
      }
    };

    fetchSymbolDetails();
  }, [selectedSymbol]);

  const BORDER = isDark ? BORDER_DARK : BORDER_LIGHT;
  const TILE = isDark ? TILE_DARK : TILE_LIGHT;
  const PANEL_BTN_BG = isDark ? PANEL_BTN_BG_DARK : PANEL_BTN_BG_LIGHT;
  const BTN_EDGE_BG = isDark ? BTN_EDGE_BG_DARK : BTN_EDGE_BG_LIGHT;
  const INPUT_BG = isDark ? INPUT_BG_DARK : INPUT_BG_LIGHT;

  const textMain = isDark ? "text-white/80" : "text-gray-700";
  const textSub = isDark ? "text-white/60" : "text-gray-500";
  const textValue = isDark ? "text-white" : "text-gray-900";
  const labelMuted = isDark ? "text-white/70" : "text-gray-500";

  const symbolInfo = getSymbolDisplayInfo(selectedSymbol, symbolDetails);

  // Show loading when prices are not available
  const isPriceLoading = buyPrice === null || buyPrice === undefined || sellPrice === null || sellPrice === undefined;

  const handleBuyClick = async () => {
    if (isBuyLoading || isPriceLoading || !buyPrice) return;
    
    // Open the panel if not already visible
    if (onPanelOpen) {
      onPanelOpen();
    }
    
    setError(null);
    setSuccess(null);
    setIsBuyLoading(true);
    
    try {
      // Validate volume
      if (volume <= 0) {
        throw new Error("Volume must be greater than 0");
      }

      const openPrice = Number.parseFloat(buyPrice);
      const currentPrice = Number.parseFloat(buyPrice);
      
      if (isNaN(openPrice) || isNaN(currentPrice)) {
        throw new Error("Invalid price");
      }

      // Calculate required margin using symbol's contract size
      // For forex, margin is typically calculated as: (lot size * contract size) / leverage
      const contractSize = symbolDetails?.contractSize || 100000; // Use database contract size, fallback to 100000
      const leverage = symbolDetails?.leverage || 400; // Use database leverage, fallback to 400
      const requiredMargin = (volume * contractSize * openPrice) / leverage;

      // Calculate stopLoss based on Close At Loss settings
      let stopLoss: number | undefined;
      if (enableCloseAtLoss) {
        if (closeAtLossRate && !closeAtLossAmount) {
          stopLoss = Number.parseFloat(closeAtLossRate);
        } else if (closeAtLossAmount && !closeAtLossRate) {
          // Calculate price from loss amount
          stopLoss = openPrice - (Number.parseFloat(closeAtLossAmount) / (volume * contractSize));
        } else if (closeAtLossRate && closeAtLossAmount) {
          // Use rate if both provided
          stopLoss = Number.parseFloat(closeAtLossRate);
        }
      }

      // Calculate takeProfit based on Close At Profit settings
      let takeProfit: number | undefined;
      if (enableCloseAtProfit) {
        if (closeAtProfitRate && !closeAtProfitAmount) {
          takeProfit = Number.parseFloat(closeAtProfitRate);
        } else if (closeAtProfitAmount && !closeAtProfitRate) {
          // Calculate price from profit amount
          takeProfit = openPrice + (Number.parseFloat(closeAtProfitAmount) / (volume * contractSize));
        } else if (closeAtProfitRate && closeAtProfitAmount) {
          // Use rate if both provided
          takeProfit = Number.parseFloat(closeAtProfitRate);
        }
      }

      const orderData: CreateOrderData = {
        symbol: selectedSymbol,
        orderType: "Buy",
        volume,
        openPrice,
        currentPrice,
        requiredMargin,
        stopLoss,
        takeProfit,
      };

      console.log("Creating buy order with data:", orderData);
      const response = await orderAPI.createOrder(orderData);
      console.log("Order API response:", response);
      
      if (response.success) {
        setSuccess(`Order ${response.order.orderId} created successfully!`);
        // Reset form
        setVolume(0.01);
        setEnableCloseAtProfit(false);
        setCloseAtProfitRate("");
        setCloseAtProfitAmount("");
        setEnableCloseAtLoss(false);
        setCloseAtLossRate("");
        setCloseAtLossAmount("");
        
        // Call custom handler if provided
        if (onBuyClick) {
          await onBuyClick();
        }
      }
    } catch (err: any) {
      console.error("Buy order error details:", {
        message: err.message,
        response: err.response,
        status: err.response?.status,
        data: err.response?.data,
        url: err.config?.url,
        baseURL: err.config?.baseURL,
      });
      const errorMessage = err.response?.data?.message || err.message || "Failed to create order";
      setError(errorMessage);
      console.error("Buy order error:", err);
    } finally {
      setIsBuyLoading(false);
    }
  };

  const handleSellClick = async () => {
    if (isSellLoading || isPriceLoading || !sellPrice) return;
    
    // Open the panel if not already visible
    if (onPanelOpen) {
      onPanelOpen();
    }
    
    setError(null);
    setSuccess(null);
    setIsSellLoading(true);
    
    try {
      // Validate volume
      if (volume <= 0) {
        throw new Error("Volume must be greater than 0");
      }

      const openPrice = Number.parseFloat(sellPrice);
      const currentPrice = Number.parseFloat(sellPrice);
      
      if (isNaN(openPrice) || isNaN(currentPrice)) {
        throw new Error("Invalid price");
      }

      // Calculate required margin using symbol's contract size
      const contractSize = symbolDetails?.contractSize || 100000; // Use database contract size, fallback to 100000
      const leverage = symbolDetails?.leverage || 400; // Use database leverage, fallback to 400
      const requiredMargin = (volume * contractSize * openPrice) / leverage;

      // Calculate stopLoss based on Close At Loss settings
      let stopLoss: number | undefined;
      if (enableCloseAtLoss) {
        if (closeAtLossRate && !closeAtLossAmount) {
          stopLoss = Number.parseFloat(closeAtLossRate);
        } else if (closeAtLossAmount && !closeAtLossRate) {
          // Calculate price from loss amount
          stopLoss = openPrice + (Number.parseFloat(closeAtLossAmount) / (volume * contractSize));
        } else if (closeAtLossRate && closeAtLossAmount) {
          // Use rate if both provided
          stopLoss = Number.parseFloat(closeAtLossRate);
        }
      }

      // Calculate takeProfit based on Close At Profit settings
      let takeProfit: number | undefined;
      if (enableCloseAtProfit) {
        if (closeAtProfitRate && !closeAtProfitAmount) {
          takeProfit = Number.parseFloat(closeAtProfitRate);
        } else if (closeAtProfitAmount && !closeAtProfitRate) {
          // Calculate price from profit amount
          takeProfit = openPrice - (Number.parseFloat(closeAtProfitAmount) / (volume * contractSize));
        } else if (closeAtProfitRate && closeAtProfitAmount) {
          // Use rate if both provided
          takeProfit = Number.parseFloat(closeAtProfitRate);
        }
      }

      const orderData: CreateOrderData = {
        symbol: selectedSymbol,
        orderType: "Sell",
        volume,
        openPrice,
        currentPrice,
        requiredMargin,
        stopLoss,
        takeProfit,
      };

      console.log("Creating sell order with data:", orderData);
      const response = await orderAPI.createOrder(orderData);
      console.log("Order API response:", response);
      
      if (response.success) {
        setSuccess(`Order ${response.order.orderId} created successfully!`);
        // Reset form
        setVolume(0.01);
        setEnableCloseAtProfit(false);
        setCloseAtProfitRate("");
        setCloseAtProfitAmount("");
        setEnableCloseAtLoss(false);
        setCloseAtLossRate("");
        setCloseAtLossAmount("");
        
        // Call custom handler if provided
        if (onSellClick) {
          await onSellClick();
        }
      }
    } catch (err: any) {
      console.error("Sell order error details:", {
        message: err.message,
        response: err.response,
        status: err.response?.status,
        data: err.response?.data,
        url: err.config?.url,
        baseURL: err.config?.baseURL,
      });
      const errorMessage = err.response?.data?.message || err.message || "Failed to create order";
      setError(errorMessage);
      console.error("Sell order error:", err);
    } finally {
      setIsSellLoading(false);
    }
  };

  return (
    <div className={`w-full h-full overflow-y-auto p-3 space-y-3 ${isDark ? "text-white bg-[#0B1220]" : "text-gray-900 bg-white"}`}>
      {/* Symbol Header Card */}
      <div className={`rounded-xl p-4 ${isDark ? "bg-[#0E1626]" : "bg-gray-50"} border ${isDark ? "border-white/10" : "border-gray-200"}`}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold">{symbolInfo.displayName}</h2>
            <p className={`text-xs ${isDark ? "text-white/60" : "text-gray-600"}`}>{symbolInfo.symbolCode}</p>
          </div>
        </div>

        {/* Sell/Buy Price Cards */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleSellClick();
            }}
            disabled={isSellLoading || isPriceLoading}
            className={`rounded-lg py-3 px-3 font-bold text-center transition-all duration-200 relative overflow-hidden ${isSellLoading || isPriceLoading ? "opacity-70 cursor-not-allowed" : "hover:shadow-lg active:scale-95"}`}
            style={{ backgroundColor: "rgba(220, 38, 38, 0.15)", borderColor: "#dc2626", border: "2px solid" }}
          >
            {(isSellLoading || (isPriceLoading && sellPrice === null)) && (
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div style={{
                  width: 20,
                  height: 20,
                  border: "2px solid rgba(255, 255, 255, 0.3)",
                  borderTop: "2px solid white",
                  borderRadius: "50%",
                  animation: "spin 1s linear infinite",
                }} />
              </div>
            )}
            <div className={`${(isSellLoading || (isPriceLoading && sellPrice === null)) ? "opacity-0" : ""}`}>
              <div className="text-[11px] text-red-400 mb-1">Sell</div>
              <div className="text-xl font-bold text-red-500">{sellPrice ?? "—"}</div>
            </div>
          </button>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleBuyClick();
            }}
            disabled={isBuyLoading || isPriceLoading}
            className={`rounded-lg py-3 px-3 font-bold text-center transition-all duration-200 relative overflow-hidden ${isBuyLoading || isPriceLoading ? "opacity-70 cursor-not-allowed" : "hover:shadow-lg active:scale-95"}`}
            style={{ backgroundColor: "rgba(22, 163, 74, 0.15)", borderColor: "#16a34a", border: "2px solid" }}
          >
            {(isBuyLoading || (isPriceLoading && buyPrice === null)) && (
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div style={{
                  width: 20,
                  height: 20,
                  border: "2px solid rgba(255, 255, 255, 0.3)",
                  borderTop: "2px solid white",
                  borderRadius: "50%",
                  animation: "spin 1s linear infinite",
                }} />
              </div>
            )}
            <div className={`${(isBuyLoading || (isPriceLoading && buyPrice === null)) ? "opacity-0" : ""}`}>
              <div className="text-[11px] text-green-400 mb-1">Buy</div>
              <div className="text-xl font-bold text-green-500">{buyPrice ?? "—"}</div>
            </div>
          </button>
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>

      {/* Info Cards Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className={`rounded-lg p-3 ${isDark ? "bg-[#0E1626]" : "bg-gray-50"} border ${isDark ? "border-white/10" : "border-gray-200"}`}>
          <p className={`text-[10px] font-semibold ${isDark ? "text-white/60" : "text-gray-600"} mb-1`}>LEVERAGE</p>
          <p className="text-lg font-bold text-cyan-400">1:{symbolDetails?.leverage || 20}</p>
        </div>
        <div className={`rounded-lg p-3 ${isDark ? "bg-[#0E1626]" : "bg-gray-50"} border ${isDark ? "border-white/10" : "border-gray-200"}`}>
          <p className={`text-[10px] font-semibold ${isDark ? "text-white/60" : "text-gray-600"} mb-1`}>SPREAD</p>
          <p className="text-lg font-bold text-cyan-400">—</p>
        </div>
      </div>

      {/* Volume Card */}
      <div className={`rounded-xl p-4 ${isDark ? "bg-[#0E1626]" : "bg-gray-50"} border ${isDark ? "border-white/10" : "border-gray-200"}`}>
        <p className={`text-xs font-semibold ${isDark ? "text-white/60" : "text-gray-600"} mb-2 uppercase tracking-wide`}>Volume in Lots</p>
        <div className="flex items-center gap-2 mb-3">
          <button
            type="button"
            onClick={() => setVolume(Math.max(0.01, volume - 0.01))}
            className={`w-9 h-9 rounded-lg font-bold text-lg transition-colors ${isDark ? "bg-[#182432] hover:bg-[#1f2d3d]" : "bg-gray-200 hover:bg-gray-300"}`}
          >
            −
          </button>
          <input
            type="number"
            value={volume}
            onChange={(e) => {
              const val = Number.parseFloat(e.target.value);
              if (!isNaN(val) && val >= 0.01) {
                setVolume(val);
              }
            }}
            step={0.01}
            min={0.01}
            className={`flex-1 text-center py-2 text-sm font-bold rounded-lg outline-none border ${isDark ? "bg-[#182432] border-white/10 text-white" : "bg-gray-100 border-gray-300 text-gray-900"}`}
          />
          <button
            type="button"
            onClick={() => setVolume(volume + 0.01)}
            className={`w-9 h-9 rounded-lg font-bold text-lg transition-colors ${isDark ? "bg-[#182432] hover:bg-[#1f2d3d]" : "bg-gray-200 hover:bg-gray-300"}`}
          >
            +
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <div className={`rounded-lg p-2 ${isDark ? "bg-[#0B1220]" : "bg-white"} border ${isDark ? "border-white/10" : "border-gray-200"}`}>
            <p className={`text-[10px] ${isDark ? "text-white/50" : "text-gray-500"} mb-1`}>LOT SIZE</p>
            <p className="text-sm font-bold text-cyan-400">{volume.toFixed(2)}</p>
          </div>
          <div className={`rounded-lg p-2 ${isDark ? "bg-[#0B1220]" : "bg-white"} border ${isDark ? "border-white/10" : "border-gray-200"}`}>
            <p className={`text-[10px] ${isDark ? "text-white/50" : "text-gray-500"} mb-1`}>MARGIN</p>
            <p className="text-sm font-bold text-purple-400">
              ${buyPrice && sellPrice && symbolDetails?.leverage && symbolDetails?.contractSize
                ? ((Number.parseFloat(buyPrice) + Number.parseFloat(sellPrice)) / 2 * volume * symbolDetails.contractSize / symbolDetails.leverage).toFixed(2)
                : "—"}
            </p>
          </div>
        </div>
        <p className={`text-[10px] ${isDark ? "text-white/40" : "text-gray-500"}`}>Required margin (120% safety buffer applies)</p>
      </div>

      {/* Close At Profit Card */}
      <div className={`rounded-xl p-4 ${isDark ? "bg-[#0E1626]" : "bg-gray-50"} border ${isDark ? "border-white/10" : "border-gray-200"} ${enableCloseAtProfit ? (isDark ? "border-cyan-500/50" : "border-cyan-400") : ""} transition-colors`}>
        <button
          onClick={() => setEnableCloseAtProfit(!enableCloseAtProfit)}
          className="w-full flex items-center justify-between mb-3 hover:opacity-80 transition-opacity"
        >
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">Close At Profit</span>
            <span className={`text-xs px-2 py-0.5 rounded ${enableCloseAtProfit ? "bg-cyan-500/20 text-cyan-400" : `${isDark ? "bg-white/10 text-white/60" : "bg-gray-300 text-gray-600"}`}`}>
              {enableCloseAtProfit ? "On" : "Off"}
            </span>
          </div>
          <div
            className="w-11 h-6 rounded-full transition-colors relative"
            style={{
              backgroundColor: enableCloseAtProfit ? "#1CD4F2" : isDark ? "#374151" : "#D1D5DB"
            }}
          >
            <div
              className="w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform"
              style={{
                transform: enableCloseAtProfit ? "translateX(22px)" : "translateX(2px)"
              }}
            />
          </div>
        </button>

        {enableCloseAtProfit && (
          <div className="space-y-3">
            <input
              type="text"
              inputMode="decimal"
              placeholder="Rate (Price)"
              value={closeAtProfitRate}
              onChange={(e) => setCloseAtProfitRate(e.target.value)}
              className={`w-full h-10 rounded-lg px-3 text-sm font-semibold outline-none border transition-colors ${isDark ? "bg-[#182432] border-cyan-500/30 text-white focus:border-cyan-500" : "bg-white border-cyan-300 text-gray-900 focus:border-cyan-400"}`}
            />
            <input
              type="text"
              inputMode="decimal"
              placeholder="Amount ($)"
              value={closeAtProfitAmount}
              onChange={(e) => setCloseAtProfitAmount(e.target.value)}
              className={`w-full h-10 rounded-lg px-3 text-sm font-semibold outline-none border transition-colors ${isDark ? "bg-[#182432] border-cyan-500/30 text-white focus:border-cyan-500" : "bg-white border-cyan-300 text-gray-900 focus:border-cyan-400"}`}
            />
          </div>
        )}
      </div>

      {/* Close At Loss Card */}
      <div className={`rounded-xl p-4 ${isDark ? "bg-[#0E1626]" : "bg-gray-50"} border ${isDark ? "border-white/10" : "border-gray-200"} ${enableCloseAtLoss ? (isDark ? "border-red-500/50" : "border-red-400") : ""} transition-colors`}>
        <button
          onClick={() => setEnableCloseAtLoss(!enableCloseAtLoss)}
          className="w-full flex items-center justify-between mb-3 hover:opacity-80 transition-opacity"
        >
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">Close At Loss</span>
            <span className={`text-xs px-2 py-0.5 rounded ${enableCloseAtLoss ? "bg-red-500/20 text-red-400" : `${isDark ? "bg-white/10 text-white/60" : "bg-gray-300 text-gray-600"}`}`}>
              {enableCloseAtLoss ? "On" : "Off"}
            </span>
          </div>
          <div
            className="w-11 h-6 rounded-full transition-colors relative"
            style={{
              backgroundColor: enableCloseAtLoss ? "#1CD4F2" : isDark ? "#374151" : "#D1D5DB"
            }}
          >
            <div
              className="w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform"
              style={{
                transform: enableCloseAtLoss ? "translateX(22px)" : "translateX(2px)"
              }}
            />
          </div>
        </button>

        {enableCloseAtLoss && (
          <div className="space-y-3">
            <input
              type="text"
              inputMode="decimal"
              placeholder="Rate (Price)"
              value={closeAtLossRate}
              onChange={(e) => setCloseAtLossRate(e.target.value)}
              className={`w-full h-10 rounded-lg px-3 text-sm font-semibold outline-none border transition-colors ${isDark ? "bg-[#182432] border-red-500/30 text-white focus:border-red-500" : "bg-white border-red-300 text-gray-900 focus:border-red-400"}`}
            />
            <input
              type="text"
              inputMode="decimal"
              placeholder="Amount ($)"
              value={closeAtLossAmount}
              onChange={(e) => setCloseAtLossAmount(e.target.value)}
              className={`w-full h-10 rounded-lg px-3 text-sm font-semibold outline-none border transition-colors ${isDark ? "bg-[#182432] border-red-500/30 text-white focus:border-red-500" : "bg-white border-red-300 text-gray-900 focus:border-red-400"}`}
            />
          </div>
        )}
      </div>

      {/* Messages */}
      {error && (
        <div className="rounded-lg p-3 bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-medium">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg p-3 bg-green-500/15 border border-green-500/30 text-green-400 text-xs font-medium">
          {success}
        </div>
      )}
    </div>
  );
};

export default RightPanel;
