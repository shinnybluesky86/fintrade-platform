import type React from "react";
import {
  CircleAlert,
  Wallet,
  History,
  HandCoins,
  FileChartColumn,
  Gift,
  Info,
} from "lucide-react";

const CYAN = "#1CD4F2";

// Dark theme tokens
const SURFACE_DARK = "#0E1626";
const PANEL_DARK = "#0B1220";
const BORDER_DARK = "rgba(255,255,255,0.10)";
const CHIP_BG_DARK = "#121B2A";

// Light theme tokens
const SURFACE_LIGHT = "#FFFFFF";
const PANEL_LIGHT = "#F8FAFC";
const BORDER_LIGHT = "rgba(0,0,0,0.12)";
const CHIP_BG_LIGHT = "#E5E7EB";

type RowProps = {
  label: string;
  value?: string;
  sub?: string;
  isDark: boolean;
};

const Row: React.FC<RowProps> = ({ label, value = "$0.00", sub, isDark }) => {
  const panel = isDark ? PANEL_DARK : PANEL_LIGHT;
  const border = isDark ? BORDER_DARK : BORDER_LIGHT;
  const labelColor = isDark ? "text-white/80" : "text-gray-700";
  const iconColor = isDark ? "text-white/70" : "text-gray-500";
  const valueColor = isDark ? "text-white" : "text-gray-900";
  const subColor = isDark ? "text-white/60" : "text-gray-500";

  return (
    <div
      className="h-9 flex items-center px-3 rounded"
      style={{ background: panel, border: `1px solid ${border}` }}
    >
      <div className={`flex items-center gap-2 ${labelColor} text-sm`}>
        <CircleAlert className={`w-3.5 h-3.5 ${iconColor}`} />
        <span className={labelColor}>{label}</span>
      </div>
      <span className={`ml-auto ${valueColor} text-sm`}>{value}</span>
      {sub ? <span className={`ml-2 ${subColor} text-xs`}>{sub}</span> : null}
    </div>
  );
};

const LeftItem: React.FC<{
  icon: React.ReactNode;
  text: string;
  active?: boolean;
  isDark: boolean;
}> = ({ icon, text, active, isDark }) => {
  const panel = isDark ? PANEL_DARK : PANEL_LIGHT;
  const border = isDark ? BORDER_DARK : BORDER_LIGHT;
  const textColor = active
    ? "#06121C"
    : isDark
      ? "rgba(255,255,255,0.85)"
      : "#111827";
  const iconWrapBg = active
    ? "rgba(0,0,0,0.12)"
    : isDark
      ? "#0F1A2A"
      : "#EEF2F7";
  const iconColor = active
    ? "text-black/80"
    : isDark
      ? "text-white/85"
      : "text-gray-700";

  return (
    <button
      className="w-full h-9 rounded flex items-center gap-2 px-3 text-sm"
      style={{
        background: active ? CYAN : panel,
        border: `1px solid ${border}`,
        color: textColor,
        fontWeight: active ? 600 : 500,
      }}
    >
      <div
        className="w-6 h-6 rounded grid place-items-center"
        style={{ background: iconWrapBg }}
      >
        <div className={iconColor}>{icon}</div>
      </div>
      <span>{text}</span>
    </button>
  );
};

export default function Funds() {
  const isDark =
    typeof document !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : true;

  const surface = isDark ? SURFACE_DARK : SURFACE_LIGHT;
  const panel = isDark ? PANEL_DARK : PANEL_LIGHT;
  const border = isDark ? BORDER_DARK : BORDER_LIGHT;
  const pageText = isDark ? "text-white" : "text-gray-900";
  const headingText = isDark ? "text-white" : "text-gray-800";
  const infoIcon = isDark ? "text-white/50" : "text-gray-500";
  const actionReqText = isDark ? "text-white/85" : "text-gray-800";
  const linkClass = isDark ? "text-cyan-400" : "text-cyan-600";

  return (
    <div
      className={`py-6 px-3 sm:px-4 md:px-6 ${pageText}`}
      style={{ background: "transparent" }}
    >
      {/* Page Bar */}
      <div
        className="h-11 rounded-sm flex items-center px-4 mb-4"
        style={{ background: "transparent", border: `2px solid ${border}` }}
      >
        <span className={`text-md ${headingText}`}>Funds Management</span>
      </div>

      {/* Two-column main panel */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px,460px] gap-4">
        {/* Left menu */}
        <div className="space-y-2">
          <LeftItem
            icon={<Wallet className="w-4 h-4" />}
            text="Funds Management"
            active
            isDark={isDark}
          />
          <LeftItem
            icon={<History className="w-4 h-4" />}
            text="Monetary History"
            isDark={isDark}
          />
          <LeftItem
            icon={<HandCoins className="w-4 h-4" />}
            text="Withdraw Request"
            isDark={isDark}
          />
          <LeftItem
            icon={<FileChartColumn className="w-4 h-4" />}
            text="Activity Report"
            isDark={isDark}
          />
          <LeftItem
            icon={<Gift className="w-4 h-4" />}
            text="My Bonuses"
            isDark={isDark}
          />
        </div>

        {/* Right content */}
        <div className="space-y-3">
          {/* Header Row */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div
                className="w-7 h-7 rounded-full grid place-items-center"
                style={{
                  background: isDark ? CHIP_BG_DARK : CHIP_BG_LIGHT,
                  border: `1px solid ${border}`,
                }}
              >
                <CircleAlert
                  className={`w-4 h-4 ${isDark ? "text-white/85" : "text-gray-700"}`}
                />
              </div>
              <span className={`text-sm ${actionReqText}`}>
                Action Required
              </span>
            </div>

            <button
              className={`text-xs underline underline-offset-2 ${linkClass}`}
            >
              Account Verification
            </button>

            <Info className={`w-4 h-4 ml-auto ${infoIcon}`} />
          </div>

          {/* Metric rows */}
          <div className="space-y-2">
            <Row label="Available" isDark={isDark} />
            <Row label="Equity" isDark={isDark} />
            <Row label="Maintenance Margin" isDark={isDark} />
            <Row label="Margin" value="0.00%" isDark={isDark} />
            <Row label="Profit/Loss" isDark={isDark} />
            <Row label="Exposure" isDark={isDark} />
            <Row label="Bonuses" isDark={isDark} />
            <Row label="xPoints" value="0.00" sub="/ 0.00" isDark={isDark} />
            <Row
              label="Available for cashout"
              value="0.00"
              sub="/ 0.00"
              isDark={isDark}
            />
          </div>

          {/* Full-width CTAs */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              className="h-8 w-full rounded text-sm font-semibold"
              style={{ background: CYAN, color: "#06121C" }}
            >
              Deposit
            </button>
            <button
              className="h-8 w-full rounded text-sm font-semibold border"
              style={{
                background: "transparent",
                borderColor: CYAN,
                color: CYAN,
              }}
            >
              Withdraw
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
