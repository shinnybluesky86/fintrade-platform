// src/components/cover/awardwinning.tsx
import React from "react";
import awardImg from "@/assets/images/awardwinner.png";

export default function AwardWinning() {
  return (
    <section id="awards" className="bg-white py-14">
      <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-10 items-center">
        {/* Left text */}
        <div>
          <h2 className="font-robotoCondensed text-3xl sm:text-4xl font-extrabold tracking-wide text-neutral-900 uppercase">
            An award winning platform
          </h2>

          <p className="mt-6 text-neutral-700 leading-7">
            FinTrade has been honored with multiple prestigious industry awards
            for its exceptional platform. This recognition is a testament to our
            unwavering commitment to providing you with an unparalleled online
            experience.
          </p>

          <p className="mt-4 text-neutral-700 leading-7">
            Experience our acclaimed platform today and unlock a world of
            possibilities.
          </p>
        </div>

        {/* Right image card */}
        <div className="rounded-xl border border-neutral-200 shadow-[0_8px_24px_-10px_rgba(0,0,0,0.25)] bg-white">
          <div className="relative w-full h-[360px] sm:h-[420px]">
            <img
              src={awardImg}
              alt="FinTrade award trophy"
              className="absolute inset-0 w-full h-full object-contain"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
