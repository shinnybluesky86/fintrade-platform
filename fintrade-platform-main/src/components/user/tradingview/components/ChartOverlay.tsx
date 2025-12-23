/**
 * Chart Overlay Component
 * Displays crosshair labels and virtual crosshair lines
 */

import type React from "react";
import type { CrosshairData } from "../types";
import { getSymbolPrecision } from "../../../../config/symbols";

interface ChartOverlayProps {
  crosshairData: CrosshairData;
  symbol: string;
  isMobile: boolean;
}

export const ChartOverlay: React.FC<ChartOverlayProps> = ({
  crosshairData,
  symbol,
  isMobile,
}) => {
  if (crosshairData.x === null || crosshairData.y === null || crosshairData.price === null || crosshairData.time === null) {
    return null;
  }

  return (
    <>
      {/* Virtual Crosshair Lines */}
      {/* Vertical Line */}
      <div
        className="absolute pointer-events-none z-[50] dark:border-l-white/50 border-l-black/30"
        style={{
          left: crosshairData.x,
          top: 0,
          width: '1px',
          height: '100%',
          borderLeft: '1px dashed',
        }}
      />
      
      {/* Horizontal Line */}
      <div
        className="absolute pointer-events-none z-[50] dark:border-t-white/50 border-t-black/30"
        style={{
          left: 0,
          top: crosshairData.y,
          width: '100%',
          height: '1px',
          borderTop: '1px dashed',
        }}
      />

      {/* Price Label on Right Side */}
      <div
        className={`absolute ${isMobile ? "right-1" : "right-2"} bg-[#00D4FF] text-black ${isMobile ? "p-1 px-1.5" : "p-1.5 px-2.5"} rounded-md ${isMobile ? "text-[10px]" : "text-[13px]"} font-semibold font-mono pointer-events-none z-[100] shadow-[0_3px_12px_rgba(0,0,0,0.3)] border border-black/10 ${isMobile ? "min-w-[60px]" : "min-w-[80px]"} text-center`}
        style={{
          top: Math.max(isMobile ? 60 : 8, Math.min(window.innerHeight - 100, crosshairData.y - 12)),
        }}
      >
        {crosshairData.price.toFixed(getSymbolPrecision(symbol))}
      </div>

      {/* Date/Time Label at Bottom */}
      <div
        className={`absolute ${isMobile ? "bottom-[100px]" : "bottom-10"} bg-[#00D4FF] text-black ${isMobile ? "p-1 px-1.5" : "p-1.5 px-2.5"} rounded-md ${isMobile ? "text-[10px]" : "text-[13px]"} font-semibold font-mono pointer-events-none z-[100] shadow-[0_3px_12px_rgba(0,0,0,0.3)] border border-black/10 ${isMobile ? "min-w-[140px]" : "min-w-[180px]"} text-center flex flex-col leading-[1.3]`}
        style={{
          left: Math.max(8, Math.min((isMobile ? window.innerWidth - 100 : window.innerWidth - 200), crosshairData.x - (isMobile ? 50 : 90))),
        }}
      >
        <div className={`${isMobile ? "text-[11px]" : "text-sm"} font-bold`}>
          {crosshairData.price.toFixed(getSymbolPrecision(symbol))}
        </div>
        <div className={`${isMobile ? "text-[9px]" : "text-[11px]"} opacity-90 mt-0.5`}>
          {crosshairData.time ? crosshairData.time.replace(' GMT', '') : ''}
        </div>
      </div>
    </>
  );
};

