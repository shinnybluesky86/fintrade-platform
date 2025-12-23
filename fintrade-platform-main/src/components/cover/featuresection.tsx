import React from "react";
import awardImg from "@/assets/images/awards.jpg";
import safetyImg from "@/assets/images/gold_lock.png";
import badgeImg from "@/assets/images/badge.png";
import assetsImg from "@/assets/images/tradingassets.png";

type Card = {
  title: string;
  image: string;
  lines: string[];
};

const cards: Card[] = [
  {
    title: "AWARDS",
    image: awardImg,
    lines: ["Award-winner for 3 years", "straight!"],
  },
  {
    title: "SAFETY SYSTEMS",
    image: safetyImg,
    lines: ["Highest security PSI and", "SSL"],
  },
  {
    title: "REGULATIONS",
    image: badgeImg,
    lines: ["Regulated by the FSA,", "license number: SD034"],
  },
  {
    title: "600+ ASSETS",
    image: assetsImg,
    lines: ["Commodities, indices,", "stocks and more"],
  },
];

export default function Features() {
  return (
    <section id="why" className="py-10 sm:py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2 className="font-robotoCondensed text-center text-3xl sm:text-4xl font-extrabold tracking-wide text-gray-900 mb-10">
          WHY TRADE WITH <span className="text-gray-900">FINTRADE?</span>
        </h2>

        <div className="grid gap-6 sm:gap-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((c) => (
            <div
              key={c.title}
              className="rounded-xl bg-white shadow-[0_8px_24px_-10px_rgba(0,0,0,0.25)] border border-gray-200 overflow-hidden"
            >
              {/* Image fills the upper space, edge to edge */}
              <div className="h-40 sm:h-44 md:h-48 lg:h-52">
                <img
                  src={c.image}
                  alt={c.title}
                  className="w-full h-full object-cover block"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              {/* Text block */}
              <div className="px-6 pt-5 pb-6 text-center">
                <div className="font-robotoCondensed text-2xl font-extrabold text-gray-900 tracking-wide">
                  {c.title}
                </div>
                <div className="mt-3 text-gray-700 leading-6">
                  {c.lines.map((l, i) => (
                    <div key={i}>{l}</div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
