import React, { useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";
import { Link, NavLink } from "react-router-dom";

const links = [
  { to: "#trading", label: "Trading" },
  { to: "#markets", label: "Markets" },
  { to: "#knowledge", label: "Knowledge center" },
  { to: "#about", label: "About" },
];

export default function CoverNavbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={[
        "fixed top-0 left-0 w-full z-50 transition-colors duration-300",
        scrolled ? "bg-black/95 border-b border-neutral-800" : "bg-transparent",
      ].join(" ")}
    >
      <nav className="max-w-7xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between">
        {/* Left cluster: brand + links */}
        <div className="flex items-center gap-10">
          <Link to="/" className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-lg bg-yellow-500 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-black" />
            </span>
            <span
              className={[
                "text-xl font-bold tracking-tight",
                scrolled ? "text-white" : "text-neutral-900",
              ].join(" ")}
            >
              FinTrade
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-10">
            {links.map((l) => (
              <a
                key={l.to}
                href={l.to}
                className={[
                  "text-sm font-medium",
                  scrolled
                    ? "text-white/80 hover:text-white"
                    : "text-neutral-900 hover:text-black",
                ].join(" ")}
              >
                {l.label}
              </a>
            ))}
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-4">
          <div
            className={[
              "text-sm font-medium",
              scrolled ? "text-white/80" : "text-white",
            ].join(" ")}
          >
            EN
          </div>
          <NavLink
            to="/signin"
            className={[
              "text-sm font-medium",
              scrolled
                ? "text-white/80 hover:text-white"
                : "text-white hover:text-white",
            ].join(" ")}
          >
            Login
          </NavLink>
        </div>
      </nav>
    </header>
  );
}
