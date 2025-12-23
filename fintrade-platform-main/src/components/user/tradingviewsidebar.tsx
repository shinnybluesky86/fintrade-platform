import type React from "react";
import {
  AlignJustify,
  ArrowUpDown,
  ClipboardList,
  Archive,
  Wallet,
  Coins,
  SunMedium,
  MessageCircle,
  X,
  Moon,
  LogOut,
} from "lucide-react";
import { FaChartLine } from "react-icons/fa6";
import { useNavigate, useLocation } from "react-router-dom";

type SidebarProps = {
  variant?: "fixed" | "inline";
  onClose?: () => void;
  onThemeToggle?: () => void;
  onHamburger?: () => void;
  theme?: "light" | "dark";
};

const ACTIVE_CYAN = "#14B8FF";

function Item({
  label,
  icon,
  active,
  onClick,
  isDark,
}: {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  isDark: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative w-full rounded-[10px] px-2 py-2 flex flex-col items-center transition-colors ${
        isDark ? "hover:bg-white/5" : "hover:bg-black/5"
      }`}
    >
      <div
        className={
          active ? "text-[#14B8FF]" : isDark ? "text-white/85" : "text-gray-800"
        }
      >
        {icon}
      </div>
      <span
        className={`mt-1 text-[11px] leading-tight ${
          active ? "text-[#14B8FF]" : isDark ? "text-white/70" : "text-gray-600"
        }`}
      >
        {label}
      </span>
      {active && (
        <span
          className="absolute right-0 top-2 bottom-2 w-[2px] rounded-full"
          style={{ backgroundColor: ACTIVE_CYAN }}
        />
      )}
    </button>
  );
}

const TradingViewSidebar: React.FC<SidebarProps> = ({
  variant = "fixed",
  onClose,
  onThemeToggle,
  onHamburger,
  theme,
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleSignOut = () => {
    // Clear user tokens from localStorage
    localStorage.removeItem("userToken");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userName");
    localStorage.removeItem("userId");
    localStorage.removeItem("masterAccessToken_user");
    
    // Redirect to sign in page
    navigate("/signin", { replace: true });
  };

  // prefer explicit prop, otherwise fall back
  const isDark = theme
    ? theme === "dark"
    : document.documentElement.classList.contains("dark");

  const items = [
    {
      label: "Markets",
      icon: <FaChartLine className="w-5 h-5" />,
      path: "/trade",
    },
    {
      label: "Opened Positions",
      icon: <ArrowUpDown className="w-5 h-5" />,
      path: "/positions",
    },
    {
      label: "Orders",
      icon: <ClipboardList className="w-5 h-5" />,
      path: "/orders",
    },
    {
      label: "Closed Positions",
      icon: <Archive className="w-5 h-5" />,
      path: "/history",
    },
    {
      label: "Deposit",
      icon: <Wallet className="w-5 h-5" />,
      path: "__deposit__",
    },
    { label: "Funds", icon: <Coins className="w-5 h-5" />, path: "/funds" },
    {
      label: isDark ? "Light Mode" : "Dark Mode",
      icon: isDark ? (
        <SunMedium className="w-5 h-5" />
      ) : (
        <Moon className="w-5 h-5" />
      ),
      path: "__theme__",
    },
    {
      label: "Live Chat",
      icon: <MessageCircle className="w-5 h-5" />,
      path: "__livechat__",
    },
    {
      label: "Sign Out",
      icon: <LogOut className="w-5 h-5" />,
      path: "__signout__",
    },
  ];

  return (
    <aside
      className={`sticky top-0 min-h-screen w-[clamp(140px,12vw,180px)] border-r ${
        isDark ? "bg-[#0B131F] text-white border-white/10" : "bg-white text-gray-900 border-black/10"
      }`}
    >
      <div className="h-14 relative flex items-center justify-center">
        <button
          type="button"
          aria-label="Menu"
          onClick={() => onHamburger?.()}
          className={`absolute left-2 p-2 rounded pointer-events-auto ${
            isDark ? "hover:bg-white/5" : "hover:bg-black/5"
          }`}
          title="Menu"
        >
          <AlignJustify
            className={`w-5 h-5 ${isDark ? "text-white/90" : "text-gray-800"}`}
          />
        </button>

        <span className="text-sm font-medium">Menu</span>

        {variant === "inline" && (
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className={`absolute right-2 p-2 rounded ${
              isDark ? "hover:bg-white/5" : "hover:bg-black/5"
            }`}
          >
            <X
              className={`w-4 h-4 ${isDark ? "text-white/80" : "text-gray-700"}`}
            />
          </button>
        )}
      </div>

      <nav className="px-4 pt-1">
        <ul className="flex flex-col gap-2">
          {/* Trading Section */}
          {items.slice(0, 6).map((it) => {
            const active =
              it.path !== "__theme__" &&
              it.path !== "__deposit__" &&
              it.path !== "__livechat__" &&
              it.path !== "__signout__" &&
              (location.pathname === it.path ||
                location.pathname.startsWith(it.path));
            return (
              <li key={it.label}>
                <Item
                  label={it.label}
                  icon={it.icon}
                  active={active}
                  isDark={isDark}
                  onClick={() => {
                    if (it.path === "__theme__") return onThemeToggle?.();
                    if (it.path === "__deposit__")
                      return navigate(location.pathname, {
                        state: { modal: "deposit" },
                      });
                    if (it.path === "__livechat__")
                      return navigate(location.pathname, {
                        state: { modal: "livechat" },
                      });
                    if (it.path === "__signout__") return handleSignOut();
                    navigate(it.path);
                  }}
                />
              </li>
            );
          })}
          
          {/* Divider */}
          <div 
            className="h-px w-full opacity-20"
            style={{ backgroundColor: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)" }}
          />
          
          {/* Settings & Support Section */}
          {items.slice(6).map((it) => {
            const active =
              it.path !== "__theme__" &&
              it.path !== "__deposit__" &&
              it.path !== "__livechat__" &&
              it.path !== "__signout__" &&
              (location.pathname === it.path ||
                location.pathname.startsWith(it.path));
            return (
              <li key={it.label}>
                <Item
                  label={it.label}
                  icon={it.icon}
                  active={active}
                  isDark={isDark}
                  onClick={() => {
                    if (it.path === "__theme__") return onThemeToggle?.();
                    if (it.path === "__deposit__")
                      return navigate(location.pathname, {
                        state: { modal: "deposit" },
                      });
                    if (it.path === "__livechat__")
                      return navigate(location.pathname, {
                        state: { modal: "livechat" },
                      });
                    if (it.path === "__signout__") return handleSignOut();
                    navigate(it.path);
                  }}
                />
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
};

export default TradingViewSidebar;
