import type React from "react";
import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useMatch, useNavigate } from "react-router-dom";
import {
  Home,
  Users,
  Lock,
  Settings,
  ListChecks,
  IdCard,
  Bell,
  UserCog,
  Banknote,
  LineChart,
  Briefcase,
  RotateCcw,
  BarChart3,
  LifeBuoy,
  Cog,
  Menu,
  X,
  LogOut,
  ChevronDown,
  Target,
  Menu as MenuIcon,
  Percent,
} from "lucide-react";

type SubTab = {
  to: string;
  label: string;
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
};

type Tab = {
  to: string;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  end?: boolean;
  subItems?: SubTab[];
};

const TABS: Tab[] = [
  { to: "/admin/dashboard", label: "Dashboard", icon: Home, end: true },
  { to: "/admin/workers", label: "Workers", icon: Users },
  { to: "/admin/permissions", label: "Permission", icon: Lock },
  { to: "/admin/system", label: "System Configuration", icon: Settings },
  { to: "/admin/leads-settings", label: "Leads Settings", icon: ListChecks },
  { to: "/admin/kyc", label: "KYC", icon: IdCard },
  { to: "/admin/notifications", label: "Notifications", icon: Bell },
  { to: "/admin/manager-groups", label: "Manager Groups", icon: UserCog },
  { to: "/admin/finance", label: "Finance", icon: Banknote },
  {
    to: "/admin/manager-trading",
    label: "Manager Trading",
    icon: LineChart,
    subItems: [
      { to: "/admin/manager-trading/orders/open", label: "Open Orders", icon: Target },
      { to: "/admin/manager-trading/orders/closed", label: "Closed Orders", icon: Target },
      { to: "/admin/manager-trading/margin-level", label: "Margin Level", icon: Percent },
      { to: "/admin/manager-trading/manage-symbols", label: "Manage Symbols", icon: MenuIcon },
      { to: "/admin/manager-trading/vip-groups", label: "VIP Groups", icon: Users },
      { to: "/admin/manager-trading/lots-volume", label: "Lots volume", icon: BarChart3 },
    ],
  },
  { to: "/admin/sales", label: "Sales", icon: Briefcase },
  { to: "/admin/active-users", label: "Dashboard Users", icon: RotateCcw },
  { to: "/admin/reports", label: "Reports", icon: BarChart3 },
  { to: "/admin/support", label: "Support Ticket", icon: LifeBuoy },
  { to: "/admin/settings", label: "Settings", icon: Cog },
];

type TabItemProps = Tab & {
  className?: string;
  onClick?: () => void;
  isMobile?: boolean;
};

const TabItem: React.FC<TabItemProps> = ({
  to,
  label,
  icon: Icon,
  end,
  subItems,
  className = "",
  onClick,
  isMobile = false,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLLIElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  // Check if current path matches the main tab or any sub-item
  const match = useMatch({ path: to, end: !!end });
  const isActive = !!match || (subItems?.some((sub) => {
    // Handle parameterized routes (e.g., /orders/:status)
    if (sub.to.includes("/orders/")) {
      return location.pathname.startsWith("/admin/manager-trading/orders/");
    }
    return location.pathname === sub.to;
  }) ?? false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  // Close dropdown when route changes
  useEffect(() => {
    setIsDropdownOpen(false);
  }, [location.pathname]);

  const handleMainClick = (e: React.MouseEvent) => {
    if (subItems && subItems.length > 0) {
      e.preventDefault();
      setIsDropdownOpen(!isDropdownOpen);
    } else {
      onClick?.();
    }
  };

  const handleSubItemClick = (subTo: string) => {
    navigate(subTo);
    setIsDropdownOpen(false);
    onClick?.();
  };

  if (subItems && subItems.length > 0) {
    return (
      <li ref={dropdownRef} className="leading-none relative">
        <button
          onClick={handleMainClick}
          className={[
            "inline-flex items-center gap-2 text-sm transition-colors",
            isActive ? "text-violet-600" : "text-gray-600 hover:text-gray-900",
            className,
          ].join(" ")}
        >
          <Icon className="w-4 h-4" />
          <span>{label}</span>
          <ChevronDown
            className={[
              "w-4 h-4 transition-transform",
              isDropdownOpen ? "rotate-180" : "",
            ].join(" ")}
          />
        </button>
        {isDropdownOpen && (
          <div
            className={[
              "absolute z-50 mt-1 min-w-[200px] rounded-md border border-gray-200 bg-white shadow-lg",
              isMobile ? "static mt-2 w-full" : "top-full left-0",
            ].join(" ")}
          >
            <ul className="py-1">
              {subItems.map((subItem) => {
                const SubIcon = subItem.icon || Target;
                // Handle parameterized routes (e.g., /orders/:status)
                const isSubActive = subItem.to.includes("/orders/")
                  ? location.pathname.startsWith("/admin/manager-trading/orders/") && 
                    (subItem.to.endsWith("/open") ? location.pathname.endsWith("/open") : 
                     subItem.to.endsWith("/closed") ? location.pathname.endsWith("/closed") : false)
                  : location.pathname === subItem.to;
                return (
                  <li key={subItem.to}>
                    <button
                      onClick={() => handleSubItemClick(subItem.to)}
                      className={[
                        "w-full flex items-center gap-2 px-4 py-2 text-sm text-left transition-colors",
                        isSubActive
                          ? "bg-violet-50 text-violet-600"
                          : "text-gray-700 hover:bg-gray-50",
                      ].join(" ")}
                    >
                      <SubIcon className="w-4 h-4" />
                      <span>{subItem.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </li>
    );
  }

  return (
    <li className="leading-none">
      <NavLink
        to={to}
        end={end}
        onClick={onClick}
        className={[
          "inline-flex items-center gap-2 text-sm transition-colors",
          isActive ? "text-violet-600" : "text-gray-600 hover:text-gray-900",
          className,
        ].join(" ")}
      >
        <Icon className="w-4 h-4" />
        <span>{label}</span>
      </NavLink>
    </li>
  );
};

const AdminHeaderTabs: React.FC = () => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!open) return;
      const t = e.target as Node;
      if (wrapRef.current && !wrapRef.current.contains(t)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const handleSignOut = () => {
    // Clear admin token from localStorage
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminEmail");
    localStorage.removeItem("adminName");
    localStorage.removeItem("adminId");
    localStorage.removeItem("masterAccessToken_admin");
    
    // Redirect to admin sign in page
    navigate("/admin/signin", { replace: true });
  };

  return (
    <header className="w-full bg-white border-b border-gray-200">
      <div ref={wrapRef} className=" mx-auto px-3 sm:px-4">
        {/* Mobile top row: hamburger on the left only */}
        <div className="md:hidden py-2">
          <button
            aria-label="Toggle navigation"
            aria-expanded={open}
            aria-controls="admin-tabs-mobile"
            onClick={() => setOpen((v) => !v)}
            className="p-2 rounded text-violet-600 hover:bg-gray-100"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Desktop tabs (wrap, non-scrollable) */}
        <nav className="hidden md:block">
          <ul className="flex flex-wrap items-center gap-x-12 gap-y-3 py-2">
            {TABS.map((tab) => (
              <TabItem key={tab.to} {...tab} isMobile={false} />
            ))}
            {/* Sign Out Button */}
            <li>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </li>
          </ul>
        </nav>

        {/* Mobile dropdown (stacked) */}
        {open && (
          <nav
            id="admin-tabs-mobile"
            className="md:hidden border-t border-gray-200 pt-2 pb-3"
          >
            <ul className="grid grid-cols-1 gap-2">
              {TABS.map((tab) => (
                <TabItem
                  key={tab.to}
                  {...tab}
                  className="px-1 py-1"
                  isMobile={true}
                  onClick={() => {
                    if (!tab.subItems || tab.subItems.length === 0) {
                      setOpen(false);
                    }
                  }}
                />
              ))}
              {/* Mobile Sign Out Button */}
              <li>
                <button
                  onClick={() => {
                    setOpen(false);
                    handleSignOut();
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors w-full"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </li>
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
};

export default AdminHeaderTabs;
