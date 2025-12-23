import type React from "react";
import { useEffect, useState } from "react";
import {
  X,
  UserRound,
  Wrench,
  Wallet,
  Settings,
  BookOpenText,
  LifeBuoy,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { createPortal } from "react-dom";
import axios from "axios";

const PANEL_BG = "#0B131F";
const BORDER = "rgba(255,255,255,0.10)";
const CYAN = "#1CD4F2";

type DrawerProps = {
  open: boolean;
  onClose: () => void;
};

type User = {
  firstName?: string;
  lastName?: string;
  email?: string;
};

const Row: React.FC<{
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}> = ({ icon, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full h-11 px-4 flex items-center justify-between text-white/90 hover:bg-white/5"
  >
    <span className="flex items-center gap-3">
      <span className="text-white/85">{icon}</span>
      <span className="text-[13px]">{label}</span>
    </span>
    <ChevronRight className="w-4 h-4 text-white/40" />
  </button>
);

export default function HamburgerDrawer({ open, onClose }: DrawerProps) {
  const [user, setUser] = useState<User | null>(null);

  // Fetch current user (same approach as in UserMenu)
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token =
          localStorage.getItem("userToken") ||
          localStorage.getItem("adminToken");
        if (!token) return;

        const res = await axios.get("https://daimondrock-ai.com/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data?.user) setUser(res.data.user);
      } catch (e) {
        // silent fail – keep UI usable
        console.error("Failed to fetch user for HamburgerDrawer:", e);
      }
    };
    if (open) fetchUser();
  }, [open]);

  // lock scroll while open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const emailText =
    user?.email ??
    // fallback, but avoid hardcoding someone else's address
    "user@example.com";

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[1000] bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed inset-y-0 left-0 z-[1001] w-[360px] max-w-[92vw]">
        <div
          className="h-full rounded-r-xl shadow-2xl border flex flex-col"
          style={{ background: PANEL_BG, borderColor: BORDER }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div
            className="h-14 px-4 flex items-center justify-between border-b"
            style={{ borderColor: BORDER }}
          >
            <div className="flex items-center gap-3">
              {/* Account avatar chip (like screenshot) */}
              <div
                className="relative grid place-items-center w-9 h-9 rounded-full"
                style={{ background: "#0F1929", border: `1px solid ${BORDER}` }}
              >
                <UserRound className="w-[18px] h-[18px] text-white/90" />
                <span
                  className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full"
                  style={{
                    background: CYAN,
                    boxShadow: `0 0 0 2px ${PANEL_BG}`,
                  }}
                />
              </div>

              <div className="leading-tight">
                <div className="text-[13px] text-white/90 truncate max-w-[220px]">
                  {emailText}
                </div>
                <button className="text-[11px] text-cyan-400 underline underline-offset-2">
                  Complete Account Verification
                </button>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="p-2 rounded hover:bg-white/5"
            >
              <X className="w-4 h-4 text-white/70" />
            </button>
          </div>

          {/* Items */}
          <div className="py-2">
            <Row icon={<UserRound className="w-4 h-4" />} label="Account" />
            <Row icon={<Wrench className="w-4 h-4" />} label="Tools" />
            <Row icon={<Wallet className="w-4 h-4" />} label="Withdraw" />
            <Row icon={<Settings className="w-4 h-4" />} label="Setting" />
            <Row
              icon={<BookOpenText className="w-4 h-4" />}
              label="Tutorials"
            />
            <Row
              icon={<LifeBuoy className="w-4 h-4" />}
              label="Help & Support"
            />
            <div className="mt-2 border-t" style={{ borderColor: BORDER }} />
            <Row icon={<LogOut className="w-4 h-4" />} label="Logout" />
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
