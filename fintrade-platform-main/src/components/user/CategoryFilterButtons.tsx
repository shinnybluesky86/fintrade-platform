import React, { memo, useState, useEffect } from "react";

type Props = {
  activeGroup: string;
  onGroupChange: (group: string) => void;
  isDark?: boolean;
};

const CYAN = "#1CD4F2";

// dark theme tokens
const CHIP_BG_DARK = "rgba(255,255,255,0.08)";
const CHIP_BORDER_DARK = "rgba(255,255,255,0.15)";

// light theme tokens
const CHIP_BG_LIGHT = "rgba(0,0,0,0.06)";
const CHIP_BORDER_LIGHT = "rgba(0,0,0,0.12)";

const CATEGORIES = ["Forex", "Index", "Commodities", "Stocks", "Crypto"];

function CategoryFilterButtons({ activeGroup, onGroupChange, isDark = true }: Props) {
  const [isMobile, setIsMobile] = useState(false);
  const CHIP_BG = isDark ? CHIP_BG_DARK : CHIP_BG_LIGHT;
  const CHIP_BORDER = isDark ? CHIP_BORDER_DARK : CHIP_BORDER_LIGHT;
  
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <div className="flex items-center gap-2 flex-wrap px-2 pt-1" style={{ justifyContent: "space-between" }}>
      <div className="flex items-center gap-2 flex-wrap">
        {CATEGORIES.map((category) => {
        const active = category === activeGroup;
        return (
          <button
            key={category}
            onClick={() => onGroupChange(category)}
            className={isMobile ? "h-7 px-2 rounded-full text-[10px] font-semibold border transition-all duration-150 ease-out active:scale-95" : "h-8 px-3 rounded-full text-xs font-semibold border transition-all duration-150 ease-out active:scale-95"}
            style={{
              background: active ? CYAN : CHIP_BG,
              borderColor: CHIP_BORDER,
              color: active
                ? "#06121C"
                : isDark
                  ? "rgba(255,255,255,0.92)"
                  : "#0F172A",
              touchAction: "manipulation",
              cursor: "pointer",
            }}
          >
            {category}
          </button>
        );
      })}
      </div>
    </div>
  );
}

export default memo(CategoryFilterButtons);
