import type React from "react";
import { createContext, useContext } from "react";

export type HeroState = {
  title?: string;
  subtitle?: string;
  /** Row that sits right under the hero (e.g., stat cards) */
  under?: React.ReactNode;
  /** Right-side actions inside the hero header */
  actions?: React.ReactNode;
};

export type HeroCtx = {
  hero: HeroState;
  setHero: (next: HeroState) => void;
  resetHero: () => void;
};

export const HeroContext = createContext<HeroCtx | null>(null);

export const useAdminHeader = () => {
  const ctx = useContext(HeroContext);
  if (!ctx)
    throw new Error("useAdminHeader must be used within <AdminLayout />");
  return ctx;
};
