/**
 * Hook for managing chart theme
 */
import { useState, useEffect } from "react";

export interface ThemeStyles {
  navBg: string;
  navBorder: string;
  navText: string;
  navHover: string;
  btnActive: string;
  btnActiveText: string;
  backgroundColor: string;
  textColor: string;
  gridColor: string;
  crosshairColor: string;
}

export function useChartTheme() {
  const [theme, setTheme] = useState<"dark" | "light">(() => 
    typeof document !== 'undefined' && document.documentElement.classList.contains("dark") ? "dark" : "light"
  );
  
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const el = document.documentElement;
    const updateTheme = () => {
      setTheme(el.classList.contains("dark") ? "dark" : "light");
    };
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const isDark = theme === "dark";
  const themeStyles: ThemeStyles = {
    navBg: isDark ? "#0E1626" : "#F8F9FA",
    navBorder: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)",
    navText: isDark ? "#E5E7EB" : "#111827",
    navHover: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)",
    btnActive: "#00D4FF",
    btnActiveText: "#000000",
    backgroundColor: isDark ? "#0B1220" : "#FFFFFF",
    textColor: isDark ? "#E5E7EB" : "#111827",
    gridColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
    crosshairColor: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)",
  };

  return { theme, isDark, themeStyles };
}

