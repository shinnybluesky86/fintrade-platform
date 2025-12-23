import React from "react";
import award from "@/assets/images/awards.jpg";
import goldLock from "@/assets/images/gold_lock.png";
import badge from "@/assets/images/badge.png";
import tradingassets from "@/assets/images/tradingassets.png";

export default function WhyTradeSection() {
  const FEATURES = [
    {
      title: "AWARDS",
      description: "Award-winner for 3 years straight!",
      image: award,
    },
    {
      title: "SAFETY SYSTEMS",
      description: "Highest security PSI and SSL",
      image: goldLock,
    },
    {
      title: "REGULATIONS",
      description: "Regulated by the FSA, license number: SD034",
      image: badge,
    },
    {
      title: "600+ ASSETS",
      description: "Commodities, indices, stocks and more",
      image: tradingassets,
    },
  ];

  return (
    <section className="bg-gray-50 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
        <h2 className="font-robotoCondensed text-3xl sm:text-4xl font-extrabold tracking-wide text-gray-900">
          WHY TRADE WITH FINTRADE
        </h2>

        <div className="mt-12 grid gap-6 sm:gap-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-xl bg-white shadow-[0_8px_24px_-10px_rgba(0,0,0,0.25)] border border-gray-200 overflow-hidden"
            >
              {/* Image fills the upper space, edge to edge */}
              <div className="h-40 sm:h-44 md:h-48 lg:h-52">
                <img
                  src={f.image}
                  alt={f.title}
                  className="w-full h-full object-cover block"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              {/* Text block */}
              <div className="px-6 pt-5 pb-6 text-center">
                <div className="font-robotoCondensed text-2xl font-extrabold text-gray-900 tracking-wide">
                  {f.title}
                </div>
                <p className="mt-3 text-gray-700 leading-6">{f.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
