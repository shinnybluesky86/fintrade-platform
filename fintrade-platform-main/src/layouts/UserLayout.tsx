import type React from "react";
import { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/components/user/navbar";
import TradingViewSidebar from "@/components/user/tradingviewsidebar";
import HamburgerDrawer from "@/components/user/accountmenu";
import NotificationsPanel from "@/components/user/notifications";
import DepositModal from "@/components/user/depositmodal";
import LiveChatModal from "@/components/user/livechatmodal";

const NAV_H = 56;
function applyThemeToDOM(t: "light" | "dark") {
  document.documentElement.classList.toggle("dark", t === "dark");
  document.documentElement.setAttribute("data-theme", t);
  localStorage.setItem("theme", t);
}

export default function UserLayout({
  children,
  theme,
  setTheme,
}: {
  children: React.ReactNode;
  theme: "light" | "dark";
  setTheme: (t: "light" | "dark") => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [hamburgerOpen, setHamburgerOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // NEW: modal states driven by router state
  const [depositOpen, setDepositOpen] = useState(false);
  const [liveChatOpen, setLiveChatOpen] = useState(false);

  // Refs for dynamic width calculation
  const sidebarRef = useRef<HTMLDivElement>(null);
  const [mainWidth, setMainWidth] = useState<number | null>(null);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    applyThemeToDOM(next);
    setTheme(next);
  };

  // keep DOM in sync with current theme value
  useEffect(() => {
    applyThemeToDOM(theme);
  }, [theme]);

  // respond to router state changes from sidebar clicks
  useEffect(() => {
    const modal = (location.state as any)?.modal;
    if (modal === "deposit") setDepositOpen(true);
    if (modal === "livechat") setLiveChatOpen(true);
  }, [location.state]);

  // clear the router state when a modal closes so back/forward stays clean
  const clearModalState = () => {
    navigate(location.pathname, { replace: true, state: {} });
  };

  // lock scroll when any overlay is open
  useEffect(() => {
    const anyOpen =
      sidebarOpen ||
      hamburgerOpen ||
      notificationsOpen ||
      depositOpen ||
      liveChatOpen;
    const prev = document.body.style.overflow;
    document.body.style.overflow = anyOpen ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [
    sidebarOpen,
    hamburgerOpen,
    notificationsOpen,
    depositOpen,
    liveChatOpen,
  ]);

  // Calculate main width dynamically based on sidebar and screen width
  useEffect(() => {
    const calculateWidths = () => {
      // Only calculate on xl screens (>= 1280px) where sidebar is visible
      const isXlScreen = window.innerWidth >= 1280;
      
      if (sidebarRef.current && isXlScreen) {
        const sidebarWidth = sidebarRef.current.offsetWidth;
        const screenWidth = window.innerWidth;
        const calculatedMainWidth = screenWidth - sidebarWidth-16;
        setMainWidth(calculatedMainWidth);
      } else {
        // Reset to null on smaller screens
        setMainWidth(null);
      }
    };

    // Small delay to ensure sidebar is rendered
    const timeoutId = setTimeout(() => {
      calculateWidths();
    }, 100);

    // Calculate on window resize
    window.addEventListener("resize", calculateWidths);

    // Use ResizeObserver for more accurate sidebar width changes
    let resizeObserver: ResizeObserver | null = null;
    if (sidebarRef.current && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        calculateWidths();
      });
      resizeObserver.observe(sidebarRef.current);
    }

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener("resize", calculateWidths);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, []);

  return (
    <div
      className={
        theme === "dark" ? "bg-[#0B1220] text-white" : "bg-white text-gray-900"
      }
    >
      <div className="min-h-screen xl:grid xl:grid-cols-[max-content,6px,1fr] xl:grid-rows-[56px,1fr]">
        {/* Sidebar */}
        <div
          ref={sidebarRef}
          className="hidden xl:block xl:row-span-2 xl:col-start-1"
        >
          <TradingViewSidebar
            variant="fixed"
            onThemeToggle={toggleTheme}
            onHamburger={() => setHamburgerOpen(true)}
            theme={theme}
          />
        </div>

        {/* Navbar */}
        <div className="xl:col-start-3 xl:row-start-1 sticky top-0 z-50">
          <Navbar
            theme={theme}
            toggleTheme={toggleTheme}
            onOpenSidebar={() => setSidebarOpen(true)}
            onOpenNotifications={() => setNotificationsOpen(true)}
            heightPx={NAV_H}
          />
        </div>

        {/* Main */}
        <main
          className="xl:col-start-3 xl:row-start-2"
          style={
            mainWidth !== null
              ? { width: `${mainWidth}px`, maxWidth: `${mainWidth}px` }
              : undefined
          }
        >
          <div className="pb-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.22 }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Mobile sidebar drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-[900] bg-black/50 xl:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
            />
            <motion.div
              className="fixed top-0 left-0 z-[901] h-screen w-[clamp(92px,8vw,112px)] xl:hidden border-r border-white/10"
              style={{ backgroundColor: "#0B131F" }}
              initial={{ x: -140 }}
              animate={{ x: 0 }}
              exit={{ x: -140 }}
              transition={{ duration: 0.2 }}
            >
              <TradingViewSidebar
                variant="inline"
                onClose={() => setSidebarOpen(false)}
                onThemeToggle={toggleTheme}
                onHamburger={() => setHamburgerOpen(true)}
                theme={theme}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Account drawer */}
      <HamburgerDrawer
        open={hamburgerOpen}
        onClose={() => setHamburgerOpen(false)}
      />

      {/* Notifications drawer */}
      <NotificationsPanel
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />

      {/* Deposit modal */}
      <DepositModal
        open={depositOpen}
        onClose={() => {
          setDepositOpen(false);
          clearModalState();
        }}
      />

      {/* Live chat modal */}
      <LiveChatModal
        open={liveChatOpen}
        onClose={() => {
          setLiveChatOpen(false);
          clearModalState();
        }}
      />
    </div>
  );
}
