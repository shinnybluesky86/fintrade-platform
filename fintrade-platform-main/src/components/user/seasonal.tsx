import React from "react";
import benefitsImg from "@/assets/images/seasonal2.png";

export default function SeasonalPromotions() {
  return (
    <section className="bg-white">
      <div className="bg-gray-50 mt-4 max-w-7xl mx-auto p-20 grid lg:grid-cols-2 gap-12 items-center">
        {/* Left content */}
        <div>
          <h2 className="font-robotoCondensed text-3xl sm:text-3xl font-extrabold text-black mb-4">
            Seasonal promotions
          </h2>
          <p className="text-neutral-700 leading-7 mb-4">
            We strive to make your trading experience even more rewarding,
            especially during the seasons of opportunity!
          </p>
          <p className="text-neutral-700 leading-7 mb-4">
            We will not reveal a lot, just keep an eye on limited-time holiday
            themed offers, discounts, and special rewards and enjoy a trading
            journey filled with thrilling bonuses, lucrative offers, and
            exciting rewards!
          </p>
          <a
            href="#"
            className="text-sky-600 underline hover:text-sky-700 text-sm font-medium"
          >
            Contact your account manager for more details
          </a>
        </div>

        {/* Right image */}
        <div className="flex justify-center">
          <img
            src={benefitsImg}
            alt="Seasonal Promotions"
            className="w-[260px] sm:w-[300px] lg:w-[340px]"
          />
        </div>
      </div>
    </section>
  );
}
