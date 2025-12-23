import type React from "react";
import { useEffect } from "react";
import { X, CreditCard, ChevronDown, Receipt } from "lucide-react";
import { createPortal } from "react-dom";

const CYAN = "#1CD4F2";

// Dark theme tokens
const SURFACE_DARK = "#0E1626";
const BORDER_DARK = "rgba(255,255,255,0.10)";
const INPUT_BG_DARK = "#0B1220";
const CHIP_BG_DARK = "#121B2A";

// Light theme tokens
const SURFACE_LIGHT = "#FFFFFF";
const BORDER_LIGHT = "rgba(0,0,0,0.12)";
const INPUT_BG_LIGHT = "#F8FAFC";
const CHIP_BG_LIGHT = "#E5E7EB";

type DepositModalProps = { open: boolean; onClose: () => void };

const FieldShell: React.FC<{
  children: React.ReactNode;
  bg: string;
  border: string;
}> = ({ children, bg, border }) => (
  <div
    className="h-9 rounded relative flex items-center px-3"
    style={{ backgroundColor: bg, border: `1px solid ${border}` }}
  >
    {children}
  </div>
);

const CheckboxRow: React.FC<{
  children: React.ReactNode;
  isDark: boolean;
}> = ({ children, isDark }) => (
  <label
    className={`flex gap-2 items-start text-xs select-none ${
      isDark ? "text-white/80" : "text-gray-700"
    }`}
  >
    <input type="checkbox" className="mt-0.5 accent-cyan-400" />
    <span>{children}</span>
  </label>
);

export default function DepositModal({ open, onClose }: DepositModalProps) {
  const isDark =
    typeof document !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : true;

  const SURFACE = isDark ? SURFACE_DARK : SURFACE_LIGHT;
  const BORDER = isDark ? BORDER_DARK : BORDER_LIGHT;
  const INPUT_BG = isDark ? INPUT_BG_DARK : INPUT_BG_LIGHT;
  const CHIP_BG = isDark ? CHIP_BG_DARK : CHIP_BG_LIGHT;

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[90] backdrop-blur-[2px]"
        style={{ background: "rgba(0,0,0,0.45)" }}
        onClick={onClose}
      />
      <div className="fixed inset-0 z-[91] grid place-items-start pt-10 sm:place-items-center sm:pt-0">
        <div
          className={`w-[520px] max-w-[92vw] rounded-lg shadow-2xl border relative ${
            isDark ? "text-white" : "text-gray-900"
          }`}
          style={{ backgroundColor: SURFACE, borderColor: BORDER }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="h-12 border-b flex items-center justify-between px-4"
            style={{ borderColor: BORDER }}
          >
            <div className="flex items-center gap-2">
              <div
                className="w-7 h-7 rounded-full grid place-items-center"
                style={{ background: CHIP_BG }}
              >
                <Receipt
                  className={`w-4 h-4 ${isDark ? "text-white/90" : "text-gray-700"}`}
                />
              </div>
              <span
                className={`font-semibold ${isDark ? "text-white" : "text-gray-900"}`}
              >
                Deposit
              </span>
            </div>
            <button
              aria-label="Close"
              onClick={onClose}
              className={`p-2 rounded ${isDark ? "hover:bg-white/10" : "hover:bg-black/10"}`}
            >
              <X
                className={`w-4 h-4 ${isDark ? "text-white/80" : "text-gray-700"}`}
              />
            </button>
          </div>

          <div className="p-4 space-y-3 text-sm">
            <div
              className={`text-xs ${isDark ? "text-white/60" : "text-gray-500"}`}
            >
              Funds Your Account
            </div>

            <FieldShell bg={INPUT_BG} border={BORDER}>
              <span
                className={`${isDark ? "text-white/80" : "text-gray-700"} text-sm`}
              >
                Choose Your Bonus
              </span>
              <ChevronDown
                className={`ml-auto w-4 h-4 ${isDark ? "text-white/50" : "text-gray-500"}`}
              />
            </FieldShell>

            <FieldShell bg={INPUT_BG} border={BORDER}>
              <span
                className={`${isDark ? "text-white/80" : "text-gray-700"} text-sm`}
              >
                Credit/Debit Card
              </span>
              <ChevronDown
                className={`ml-auto w-4 h-4 ${isDark ? "text-white/50" : "text-gray-500"}`}
              />
            </FieldShell>

            <div className="relative">
              <FieldShell bg={INPUT_BG} border={BORDER}>
                <input
                  type="number"
                  placeholder="$ Amount"
                  className={`bg-transparent outline-none w-full text-sm ${
                    isDark
                      ? "text-white placeholder-white/50"
                      : "text-gray-900 placeholder-gray-500"
                  }`}
                />
                <button
                  className="ml-2 h-6 px-2 rounded text-[11px] font-semibold"
                  style={{
                    background: isDark ? "#0F1A2A" : "#EEF2F7",
                    border: `1px solid ${BORDER}`,
                    color: isDark ? "#FFFFFF" : "#0F172A",
                  }}
                >
                  USD
                </button>
              </FieldShell>
            </div>

            <FieldShell bg={INPUT_BG} border={BORDER}>
              <input
                placeholder="Name On Card"
                className={`bg-transparent outline-none w-full text-sm ${
                  isDark
                    ? "text-white placeholder-white/50"
                    : "text-gray-900 placeholder-gray-500"
                }`}
              />
            </FieldShell>

            <FieldShell bg={INPUT_BG} border={BORDER}>
              <CreditCard
                className={`w-4 h-4 mr-2 ${isDark ? "text-white/60" : "text-gray-600"}`}
              />
              <input
                placeholder="Card number"
                className={`bg-transparent outline-none w-full text-sm ${
                  isDark
                    ? "text-white placeholder-white/50"
                    : "text-gray-900 placeholder-gray-500"
                }`}
              />
            </FieldShell>

            <div className="grid grid-cols-3 gap-2">
              <FieldShell bg={INPUT_BG} border={BORDER}>
                <input
                  placeholder="MM/YY"
                  className={`bg-transparent outline-none w-full text-sm ${
                    isDark
                      ? "text-white placeholder-white/50"
                      : "text-gray-900 placeholder-gray-500"
                  }`}
                />
              </FieldShell>
              <FieldShell bg={INPUT_BG} border={BORDER}>
                <input
                  placeholder="CVV"
                  className={`bg-transparent outline-none w-full text-sm ${
                    isDark
                      ? "text-white placeholder-white/50"
                      : "text-gray-900 placeholder-gray-500"
                  }`}
                />
              </FieldShell>
              <FieldShell bg={INPUT_BG} border={BORDER}>
                <input
                  placeholder="Exp"
                  className={`bg-transparent outline-none w-full text-sm ${
                    isDark
                      ? "text-white placeholder-white/50"
                      : "text-gray-900 placeholder-gray-500"
                  }`}
                />
              </FieldShell>
            </div>

            <div className="space-y-2 mt-1">
              <CheckboxRow isDark={isDark}>
                I agree with the Company’s{" "}
                <a className="text-cyan-500 underline ml-1">
                  Cancellation Policy
                </a>{" "}
                in order to proceed with my deposit and I certify that I have
                read the{" "}
                <a className="text-cyan-500 underline">
                  Terms &amp; Conditions
                </a>
                .
              </CheckboxRow>
              <CheckboxRow isDark={isDark}>
                Please accept the Terms &amp; Conditions
              </CheckboxRow>
            </div>

            <button
              className="w-full h-10 rounded font-semibold hover:opacity-90"
              style={{ background: CYAN, color: "#06121C" }}
            >
              Deposit
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
