import type React from "react";
import { useState, useMemo, useCallback } from "react";
import { Outlet } from "react-router-dom";
import AdminHeaderTabs from "@/components/admin/header";
import AdminHero from "@/components/admin/hero";
import { HeroContext, type HeroState } from "@/components/admin/herocontext";

const AdminLayout: React.FC = () => {
  const [hero, setHeroState] = useState<HeroState>({});

  const setHero = useCallback((next: HeroState) => {
    setHeroState((prev) => ({ ...prev, ...next }));
  }, []);

  const resetHero = useCallback(() => {
    setHeroState({});
  }, []);

  const ctxValue = useMemo(
    () => ({ hero, setHero, resetHero }),
    [hero, setHero, resetHero]
  );

  return (
    <HeroContext.Provider value={ctxValue}>
      <div className="min-h-screen bg-gray-50">
        {/* Top navigation */}
        <AdminHeaderTabs />

        {/* Hero section */}
        <AdminHero />

        {/* Page content */}
        <main className="mx-auto px-4 sm:px-6 py-6">
          <Outlet />
        </main>
      </div>
    </HeroContext.Provider>
  );
};

export default AdminLayout;
