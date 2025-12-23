import type React from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, MoreVertical, SendHorizontal } from "lucide-react";

const BRAND_CYAN = "#1CD4F2";

// Dark tokens
const SURFACE_DARK = "#0E1626";
const BORDER_DARK = "rgba(255,255,255,0.10)";
const INPUT_BG_DARK = "#0B1220";
const BUBBLE_DARK = "#0F1828";

// Light tokens
const SURFACE_LIGHT = "#FFFFFF";
const BORDER_LIGHT = "rgba(0,0,0,0.12)";
const INPUT_BG_LIGHT = "#F8FAFC";
const BUBBLE_LIGHT = "#EEF2F7";

const Diamond: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <span
    style={{
      width: size,
      height: size,
      display: "inline-block",
      background: BRAND_CYAN,
      transform: "rotate(45deg)",
      borderRadius: 4,
    }}
  />
);

type LiveChatModalProps = {
  open: boolean;
  onClose: () => void;
};

export default function LiveChatModal({ open, onClose }: LiveChatModalProps) {
  const [text, setText] = useState("");
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const isDark =
    typeof document !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : true;

  const SURFACE = isDark ? SURFACE_DARK : SURFACE_LIGHT;
  const BORDER = isDark ? BORDER_DARK : BORDER_LIGHT;
  const INPUT_BG = isDark ? INPUT_BG_DARK : INPUT_BG_LIGHT;
  const BUBBLE = isDark ? BUBBLE_DARK : BUBBLE_LIGHT;

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (open && scrollerRef.current) {
      scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
    }
  }, [open]);

  if (!open) return null;

  return createPortal(
    <>
      {/* Dim backdrop */}
      <div
        className="fixed inset-0 z-[90] backdrop-blur-[2px]"
        style={{ background: "rgba(0,0,0,0.45)" }}
        onClick={onClose}
      />

      {/* Centered panel */}
      <div className="fixed inset-0 z-[91] grid place-items-center p-3">
        <div
          className={`w-[380px] max-w-[92vw] h-[560px] max-h-[82vh] rounded-lg shadow-2xl border flex flex-col ${
            isDark ? "text-white" : "text-gray-900"
          }`}
          style={{ background: SURFACE, borderColor: BORDER }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div
            className="h-12 flex items-center gap-3 px-3 border-b"
            style={{ borderColor: BORDER }}
          >
            <button
              className={`p-1 rounded ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/10"
              }`}
              aria-label="Close chat"
              onClick={onClose}
            >
              <span
                className={`block w-2 h-2 border-l-2 border-b-2 rotate-45 ${
                  isDark ? "border-white" : "border-gray-700"
                }`}
              />
            </button>

            <Diamond />
            <div className="flex-1 leading-tight">
              <div
                className={`text-sm font-semibold ${isDark ? "text-white" : "text-gray-900"}`}
              >
                FIN.TRADE
              </div>
              <div
                className={`text-[11px] ${isDark ? "text-white/60" : "text-gray-500"}`}
              >
                A.I.M
              </div>
            </div>

            <button
              className={`p-2 rounded ${isDark ? "hover:bg-white/10" : "hover:bg-black/10"}`}
            >
              <MoreVertical
                className={`w-4 h-4 ${isDark ? "text-white/70" : "text-gray-600"}`}
              />
            </button>
            <button
              className={`p-2 rounded ${isDark ? "hover:bg-white/10" : "hover:bg-black/10"}`}
              onClick={onClose}
            >
              <X
                className={`w-4 h-4 ${isDark ? "text-white/70" : "text-gray-600"}`}
              />
            </button>
          </div>

          {/* Content area */}
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Messages scroller */}
            <div
              ref={scrollerRef}
              className="flex-1 overflow-y-auto p-3 space-y-3"
              style={{ scrollbarWidth: "thin" }}
            >
              <div
                className={`text-center text-[11px] ${isDark ? "text-white/50" : "text-gray-500"} mt-1`}
              >
                7:11 AM
              </div>

              <div
                className={`text-xs px-1 ${isDark ? "text-white/60" : "text-gray-600"}`}
              >
                Support
              </div>

              <div className="flex items-start gap-2">
                <Diamond size={14} />
                <div className="max-w-[72%]">
                  <div
                    className={`px-3 py-1.5 rounded-full text-[12px] ${
                      isDark ? "text-white/90" : "text-gray-900"
                    }`}
                    style={{
                      background: BUBBLE,
                      border: `1px solid ${BORDER}`,
                    }}
                  >
                    Hi there! Got a question? I&#39;m here to help.
                  </div>
                </div>
              </div>

              <div className="flex justify-start">
                <div
                  className={`px-3 py-1.5 rounded-full text-[12px] ${
                    isDark ? "text-white/90" : "text-gray-900"
                  }`}
                  style={{
                    background: BUBBLE,
                    border: `1px solid ${BORDER}`,
                  }}
                >
                  Hi there! Got a question? I&#39;m here to help.
                </div>
              </div>
            </div>

            {/* Composer */}
            <div className="p-3">
              <div
                className="h-9 rounded-full flex items-center pl-3 pr-1 gap-1"
                style={{ background: INPUT_BG, border: `1px solid ${BORDER}` }}
              >
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Type here.."
                  className={`flex-1 bg-transparent outline-none text-sm ${
                    isDark
                      ? "text-white placeholder-white/50"
                      : "text-gray-900 placeholder-gray-500"
                  }`}
                />
                <button
                  className="h-7 w-7 rounded-full grid place-items-center"
                  style={{ background: BRAND_CYAN }}
                  onClick={() => setText("")}
                  aria-label="Send"
                >
                  <SendHorizontal className="w-4 h-4 text-[#06121C]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
