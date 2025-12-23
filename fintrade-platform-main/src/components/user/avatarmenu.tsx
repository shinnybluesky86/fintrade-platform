import type React from "react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";

interface User {
  firstName: string;
  lastName: string;
  email: string;
}

interface UserMenuProps {
  user?: User;
  isDark: boolean;
  open?: boolean;
  onClose?: () => void;
  variant?: "dropdown" | "sidebar";
}

const UserMenu: React.FC<UserMenuProps> = ({
  isDark,
  open = false,
  onClose = () => {},
  variant = "dropdown",
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);

  // Fetch current user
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

        if (res.data.user) setUser(res.data.user);
      } catch (error) {
        console.error("Failed to fetch user:", error);
      }
    };

    fetchUser();
  }, []);

  // Click outside to close (dropdown only)
  useEffect(() => {
    if (variant !== "dropdown") return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose, variant]);

  if (variant === "dropdown" && !open) return null;

  // Theme tokens
  const bg = isDark ? "bg-black text-white" : "bg-white text-gray-900";
  const border = isDark ? "border-neutral-800" : "border-gray-200";
  const subtle = isDark ? "text-gray-400" : "text-gray-500";
  const hover = isDark
    ? "hover:bg-neutral-800 text-gray-200"
    : "hover:bg-gray-100 text-gray-800";
  const active = isDark
    ? "bg-yellow-500/20 text-yellow-400 font-medium"
    : "bg-yellow-100 text-yellow-700 font-medium";

  const menuItems = [
    { label: "Account details", path: "/account-details" },
    { label: "Manage accounts", path: "/manage-accounts" },
    { label: "Transactions history", path: "/transactions" },
    { label: "Verification center", path: "/verification" },
    { label: "Withdraw", path: "/withdraw" },
    { label: "Invite a friend", path: "/invite" },
    { label: "Deposit", path: "/deposit" },
    { label: "View Questionnaire", path: "/questionnaire" },
    { label: "Get mobile app", path: "/mobile-app" },
  ];

  const Wrapper: any = variant === "dropdown" ? "div" : "aside";

  return (
    <Wrapper
      ref={menuRef}
      className={
        variant === "dropdown"
          ? `absolute right-2 top-12 w-64 rounded-md shadow-lg border ${border} ${bg} z-50`
          : `w-64 h-[calc(100vh-3rem)] border-r ${border} ${bg}`
      }
    >
      {/* Top Profile Section */}
      <div className={`flex flex-col items-center py-4 border-b ${border}`}>
        <div className="w-12 h-12 rounded-full bg-yellow-500 flex items-center justify-center font-bold text-black text-lg">
          {user
            ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`
            : "..."}
        </div>
        {user && (
          <>
            <p className="mt-2 font-semibold">
              {user.firstName} {user.lastName}
            </p>
            <p className={`text-sm ${subtle}`}>{user.email}</p>
          </>
        )}
        <Button className="mt-3 bg-yellow-500 hover:bg-yellow-600 text-black text-sm font-medium px-4 py-1.5">
          Fund your account
        </Button>
      </div>

      {/* Menu Items */}
      <nav className="py-2">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.label}
              onClick={() => {
                navigate(item.path);
                if (variant === "dropdown") onClose();
              }}
              className={`w-full text-left px-4 py-2 text-sm rounded transition-colors ${
                isActive ? active : hover
              }`}
            >
              {item.label}
            </button>
          );
        })}

        {/* Sign Out */}
        <div className={`border-t my-2 ${border}`} />
        <button
          className={`w-full text-left px-4 py-2 text-sm font-medium ${hover}`}
          onClick={() => {
            localStorage.removeItem("userToken");
            localStorage.removeItem("adminToken");
            localStorage.removeItem("masterAccessToken_user");
            navigate("/signin");
          }}
        >
          Sign Out
        </button>
      </nav>
    </Wrapper>
  );
};

export default UserMenu;
