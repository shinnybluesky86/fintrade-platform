import React, { useEffect } from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";

const PANEL_BG = "#0E1626";
const BORDER = "rgba(255,255,255,0.10)";

type Props = {
  open: boolean;
  onClose: () => void;
};

type Item = {
  id: string;
  title: string;
  body: string;
  time: string;
  color: string; // e.g. "#FACC15"
};

const demoItems: Item[] = [
  {
    id: "1",
    title: "Account Verification 10% Bonus",
    body: "Verify your account to receive a one-time 10% bonus for a limited time.",
    time: "Just now",
    color: "#FACC15", // yellow
  },
  {
    id: "2",
    title: "Phone Verification 10% Bonus",
    body: "Add and verify your phone number to claim an additional 10% bonus.",
    time: "Just now",
    color: "#FACC15",
  },
  {
    id: "3",
    title: "Account Verification 10% Bonus",
    body: "Complete KYC to unlock higher limits and a special verification bonus.",
    time: "Just now",
    color: "#8B5CF6", // purple
  },
];

export default function NotificationsPanel({ open, onClose }: Props) {
  // prevent background scroll while open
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
      {/* blurred dim background */}
      <div
        className="fixed inset-0 z-[980] bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
      />
      {/* right drawer */}
      <aside
        className="fixed inset-y-0 right-0 z-[981] w-[420px] max-w-[92vw] flex flex-col border-l"
        style={{ backgroundColor: PANEL_BG, borderColor: BORDER }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div
          className="h-14 px-4 flex items-center justify-between border-b"
          style={{ borderColor: BORDER }}
        >
          <h2 className="text-white font-semibold">Notifications</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="p-2 rounded hover:bg-white/10"
          >
            <X className="w-4 h-4 text-white/80" />
          </button>
        </div>

        {/* list */}
        <div
          className="flex-1 overflow-y-auto divide-y"
          style={{ borderColor: BORDER }}
        >
          {demoItems.map((n) => (
            <div
              key={n.id}
              className="flex gap-3 px-4 py-3 items-start"
              style={{ borderColor: BORDER }}
            >
              <span
                className="mt-1 inline-flex h-8 w-8 rounded-full items-center justify-center text-sm font-semibold text-black/80"
                style={{ backgroundColor: n.color }}
              >
                {/* simple avatar dot */}●
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm text-white/90 font-medium truncate">
                    {n.title}
                  </p>
                </div>
                <p className="text-[12px] text-white/70 leading-snug mt-1">
                  {n.body}
                </p>
                <p className="text-[11px] text-white/50 mt-1">{n.time}</p>
              </div>
            </div>
          ))}
        </div>
      </aside>
    </>,
    document.body
  );
}
