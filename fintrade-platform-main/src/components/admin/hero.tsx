import type React from "react";
import { useLocation } from "react-router-dom";
import earth2 from "@/assets/images/earth2.png";
import { useAdminHeader } from "./herocontext";

const AdminHero: React.FC = () => {
  const { hero } = useAdminHeader();
  const { title, subtitle, under, actions } = hero || {};
  const location = useLocation();
  
  // Only show 'under' section on dashboard or manager trading subpages
  const isManagerTradingSubpage = location.pathname.startsWith("/admin/manager-trading/") 
  const shouldShowUnder = Boolean(under) && (!isManagerTradingSubpage);

  return (
    <section className="relative w-full overflow-hidden">
      {/* BG image */}
      <div
        aria-hidden
        className="absolute inset-0 bg-center bg-cover bg-no-repeat"
        style={{ backgroundImage: `url(${earth2})` }}
      />

      {/* Content */}
      <div
        className={[
          "relative text-white pt-6 lg:pt-8",
          shouldShowUnder
            ? "min-h-[280px] lg:min-h-[240px] pb-36 sm:pb-40"
            : "pb-6 lg:pb-8",
        ].join(" ")}
      >
        <div className="mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              {title && (
                <h1 className="text-2xl sm:text-3xl font-bold">{title}</h1>
              )}
              {subtitle && (
                <p className="mt-1 text-sm sm:text-base">{subtitle}</p>
              )}
            </div>
            {actions && <div className="shrink-0">{actions}</div>}
          </div>
        </div>

        {/* KPI row pinned to bottom */}
        {shouldShowUnder && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-full">
            <div className="mx-auto px-4 sm:px-6 lg:px-8">
              {under}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default AdminHero;
