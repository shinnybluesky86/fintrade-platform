// src/components/cover/sitefooter.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Apple, Play, Globe, MessageCircleMore } from "lucide-react";

const axia = [
  { to: "/about", label: "About" },
  { to: "/affiliates", label: "Affiliates" },
  { to: "/account-types", label: "Account Types" },
  { to: "/registration", label: "Registration" },
  { to: "/support", label: "Support Center" },
  { to: "/reviews", label: "Reviews" },
  { to: "/referral", label: "Referral Program" },
];

const markets = [
  { to: "/markets/cfd", label: "CFD" },
  { to: "/markets/currency-pairs", label: "Currency Pairs" },
  { to: "/markets/commodities", label: "Commodities" },
  { to: "/markets/stocks", label: "Stocks" },
  { to: "/markets/indices", label: "Indices" },
  { to: "/markets/crypto", label: "Crypto" },
];

const legal = [
  { to: "/legal/docs", label: "Legal Documents" },
  { to: "/legal/terms", label: "Terms & Conditions" },
  { to: "/legal/privacy", label: "Privacy Policy" },
  { to: "/legal/risk", label: "Risk Disclosure" },
];

export default function SiteFooter() {
  return (
    <footer className="bg-neutral-100">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid gap-10 sm:gap-12 lg:grid-cols-4">
          <div>
            <div className="font-robotoCondensed font-extrabold text-lg text-neutral-900 mb-4">
              Download our app
            </div>

            <div className="space-y-3">
              <a
                href="#"
                className="inline-flex w-56 items-center gap-3 rounded-md bg-black px-4 py-3 text-white"
              >
                <Apple className="w-5 h-5" />
                <span className="text-sm leading-none">
                  Download on the
                  <br />
                  <span className="font-semibold text-base">App Store</span>
                </span>
              </a>

              <a
                href="#"
                className="inline-flex w-56 items-center gap-3 rounded-md bg-black px-4 py-3 text-white"
              >
                <Play className="w-5 h-5" />
                <span className="text-sm leading-none">
                  Get it on
                  <br />
                  <span className="font-semibold text-base">Google Play</span>
                </span>
              </a>

              <a
                href="#"
                className="inline-flex w-56 items-center gap-3 rounded-md border px-4 py-3 text-neutral-800 hover:bg-neutral-100"
              >
                <Globe className="w-5 h-5" />
                <span className="font-medium">Web Trade</span>
              </a>

              <a
                href="#"
                className="inline-flex w-56 items-center gap-3 rounded-md border px-4 py-3 text-sky-600 hover:bg-sky-50"
              >
                <MessageCircleMore className="w-5 h-5" />
                <span className="font-semibold">Promotions</span>
              </a>
            </div>
          </div>

          <div>
            <div className="font-robotoCondensed font-extrabold text-neutral-900 mb-4">
              FinTrade
            </div>
            <ul className="space-y-3">
              {axia.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="text-neutral-700 hover:text-neutral-900"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="font-robotoCondensed font-extrabold text-neutral-900 mb-4">
              Markets
            </div>
            <ul className="space-y-3">
              {markets.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="text-neutral-700 hover:text-neutral-900"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="font-robotoCondensed font-extrabold text-neutral-900 mb-4">
              Legal
            </div>
            <ul className="space-y-3">
              {legal.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="text-neutral-700 hover:text-neutral-900"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
