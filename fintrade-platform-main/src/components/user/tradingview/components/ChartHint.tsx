/**
 * Chart Hint Component
 * Shows helpful hints to users
 */

import type React from "react";

interface ChartHintProps {
  show: boolean;
  isMobile: boolean;
  message: string;
}

export const ChartHint: React.FC<ChartHintProps> = ({
  show,
  isMobile,
  message,
}) => {
  if (!show || isMobile) return null;

  return (
    <div className="absolute bottom-[60px] left-1/2 -translate-x-1/2 bg-[#10b981] text-white px-3 py-1.5 rounded text-[11px] pointer-events-none z-[50] border border-white/20 shadow-[0_2px_8px_rgba(0,0,0,0.3)] max-w-[90%] text-center">
      {message}
    </div>
  );
};

