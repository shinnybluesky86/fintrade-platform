// src/components/cover/promotions.tsx
import React from "react";
import welcome50 from "@/assets/images/50percent.png";
import cashback from "@/assets/images/bitcoin.png";
import zeroFees from "@/assets/images/0percent.png";

type Promo = {
  title: string;
  subtitle: string;
  image: string;
  theme: "dark" | "light";
};

const PROMOS: Promo[] = [
  {
    title: "WELCOME BONUS",
    subtitle: "Up to 50% bonus on 1st deposit",
    image: welcome50,
    theme: "dark",
  },
  {
    title: "CASHBACK",
    subtitle: "Exclusive bonus on all trades",
    image: cashback,
    theme: "light",
  },
  {
    title: "0% OVERNIGHT FEES",
    subtitle: "For a whole week",
    image: zeroFees,
    theme: "dark",
  },
];

function PromoCard({ p }: { p: Promo }) {
  const isDark = p.theme === "dark";
  return (
    <div
      className={[
        "rounded-2xl overflow-hidden shadow-lg",
        isDark
          ? "bg-neutral-900 text-white"
          : "bg-white border border-neutral-200 text-neutral-900",
      ].join(" ")}
    >
      {/* Bigger media area, same cover behavior */}
      <div className="w-full h-56 sm:h-64 md:h-72 lg:h-80">
        <img
          src={p.image}
          alt={p.title}
          className="w-full h-full object-cover block"
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      </div>

      <div className="px-6 py-5 text-center">
        <div className="font-robotoCondensed text-xl font-extrabold tracking-wide uppercase">
          {p.title}
        </div>
        <div
          className={[
            "mt-2 text-sm",
            isDark ? "text-neutral-300" : "text-neutral-700",
          ].join(" ")}
        >
          {p.subtitle}
        </div>
      </div>
    </div>
  );
}

export default function Promotions() {
  return (
    <section id="promotions" className="bg-white py-14">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="font-robotoCondensed text-center text-3xl sm:text-4xl font-extrabold tracking-wide text-neutral-900 uppercase">
          Axia Trade's exciting promotions
        </h2>
        <p className="mt-4 text-center text-neutral-700 max-w-4xl mx-auto leading-7">
          Our mission is to empower you with the tools, resources, and
          promotions that will propel your trading journey to new heights.
          Explore our promotions section and embark on a profitable path to
          financial freedom today.
        </p>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {PROMOS.map((p) => (
            <PromoCard key={p.title} p={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
