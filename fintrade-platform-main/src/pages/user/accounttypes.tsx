// src/pages/user/accounttypes.tsx
import React from "react";
import { Check, Minus, ChevronLeft, ChevronRight } from "lucide-react";
import PossibilitiesSection from "@/components/user/possibilities";
import WhyTradeSection from "@/components/user/tradereasons";
function SpecRow({
  label,
  value,
}: {
  label: string;
  value: boolean | string | number;
}) {
  const isBool = typeof value === "boolean";
  return (
    <div className="flex items-center justify-between py-3 border-t border-neutral-700">
      <span className="text-sm text-neutral-300">{label}</span>
      <span className="text-sm font-medium">
        {isBool ? (
          value ? (
            <Check className="w-4 h-4 text-yellow-500" />
          ) : (
            <Minus className="w-4 h-4 text-neutral-500" />
          )
        ) : (
          <span className="text-white">{value}</span>
        )}
      </span>
    </div>
  );
}

type Plan = {
  name: "Bronze" | "Silver" | "Gold";
  badge?: string;
  highlight?: boolean;
  specs: Array<{ label: string; value: boolean | string | number }>;
};

const PLANS: Plan[] = [
  {
    name: "Bronze",
    specs: [
      { label: "Minimum Account Size", value: "$500" },
      { label: "Spread (Start from)", value: "1.8 Pips" },
      { label: "Leverage", value: "1:100" },
      { label: "Daily Market Analysis", value: true },
      { label: "Stop Out Level", value: "20%" },
      { label: "Assistance", value: "Support" },
      { label: "Welcome Bonus", value: "5%" },
      { label: "Trading Signals", value: false },
      { label: "Trading Tools", value: false },
      { label: "Long Term Financial Plan", value: false },
      { label: "Direct Line to Trading Room", value: false },
      { label: "Whatsapp Signals", value: false },
      { label: "Traders Academy", value: false },
    ],
  },
  {
    name: "Silver",
    highlight: true,
    specs: [
      { label: "Minimum Account Size", value: "$5,000" },
      { label: "Spread (Start from)", value: "1.8 Pips" },
      { label: "Leverage", value: "1:200" },
      { label: "Daily Market Analysis", value: true },
      { label: "Stop Out Level", value: "20%" },
      { label: "Assistance", value: "Account Manager" },
      { label: "Welcome Bonus", value: "10%" },
      { label: "Trading Signals", value: false },
      { label: "Trading Tools", value: true },
      { label: "Long Term Financial Plan", value: false },
      { label: "Direct Line to Trading Room", value: false },
      { label: "Whatsapp Signals", value: false },
      { label: "Traders Academy", value: false },
    ],
  },
  {
    name: "Gold",
    badge: "Most popular",
    specs: [
      { label: "Minimum Account Size", value: "$10,000" },
      { label: "Spread (Start from)", value: "1 Pips" },
      { label: "Leverage", value: "1:300" },
      { label: "Daily Market Analysis", value: true },
      { label: "Stop Out Level", value: "20%" },
      { label: "Assistance", value: "Account Manager" },
      { label: "Welcome Bonus", value: "15%" },
      { label: "Trading Signals", value: "12" },
      { label: "Trading Tools", value: true },
      { label: "Long Term Financial Plan", value: false },
      { label: "Direct Line to Trading Room", value: false },
      { label: "Whatsapp Signals", value: true },
      { label: "Traders Academy", value: true },
    ],
  },
];

function PlanCard({ plan }: { plan: Plan }) {
  const highlighted = plan.highlight;

  return (
    <div
      className={[
        "relative rounded-md bg-[#0E0E0F] border text-white",
        highlighted
          ? "border-neutral-700 shadow-[0_0_0_1px_rgba(255,255,255,0.03)]"
          : "border-neutral-800",
      ].join(" ")}
    >
      {/* Top heading */}
      <div
        className={[
          "px-5 pt-5 pb-4 text-center border-b border-neutral-800/70",
          highlighted ? "bg-black/40" : "bg-transparent",
        ].join(" ")}
      >
        <div
          className={[
            "inline-flex items-center justify-center rounded-md px-4 py-2 text-lg font-bold tracking-wide",
            highlighted
              ? "bg-neutral-900 text-white"
              : "bg-neutral-900/60 text-neutral-100",
          ].join(" ")}
        >
          {plan.name}
        </div>

        {plan.badge && (
          <div className="mt-1 text-xs text-yellow-500 font-semibold">
            {plan.badge}
          </div>
        )}
      </div>

      {/* Spec list */}
      <div className="px-5 pb-2">
        {plan.specs.map((s, i) => (
          <SpecRow key={i} label={s.label} value={s.value} />
        ))}
      </div>

      {highlighted && (
        <div className="pointer-events-none absolute inset-0 rounded-md ring-1 ring-white/5 shadow-[inset_0_0_40px_rgba(255,255,255,0.04)]" />
      )}
    </div>
  );
}

export default function AccountTypes() {
  return (
    <div className="min-h-screen w-full bg-white text-black">
      {/* Top headline area */}
      <section className="pt-16 pb-8">
        <div className="max-w-6xl mx-auto px-4">
          <h1 className="font-robotoCondensed text-center font-black uppercase tracking-wide leading-tight text-2xl sm:text-4xl md:text-[40px]">
            Explore your options and choose
            <br className="hidden sm:block" />
            <span className="font-robotoCondensed block mt-1">
              the account that suits you!
            </span>
          </h1>

          <p className="text-center text-neutral-600 mt-4 max-w-3xl mx-auto">
            Account terms and the services available to you are determined by
            your account type
          </p>
        </div>
      </section>

      {/* Cards grid with chevrons */}
      <section className="relative pb-12">
        <button
          type="button"
          className="hidden md:flex items-center justify-center absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full border border-neutral-300 text-neutral-600 hover:bg-neutral-100"
          aria-label="Previous"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <button
          type="button"
          className="hidden md:flex items-center justify-center absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full border border-neutral-300 text-neutral-600 hover:bg-neutral-100"
          aria-label="Next"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        <div className="hover:cursor-pointer max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {PLANS.map((p) => (
              <PlanCard key={p.name} plan={p} />
            ))}
          </div>
        </div>
      </section>
      <PossibilitiesSection />
      <WhyTradeSection />
    </div>
  );
}
