import React from "react";
import diamondLion from "@/assets/images/diamond_lion.png";

export default function SteadyPlatform() {
  return (
    <section className="bg-white py-14">
      <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-10 lg:items-stretch">
        {/* Left side: text with form pinned to the bottom on large screens */}
        <div className="flex flex-col lg:min-h-[560px]">
          <h2 className="font-robotoCondensed text-3xl sm:text-4xl font-extrabold tracking-wide text-neutral-900 uppercase">
            A steady platform for confident investments
          </h2>

          <p className="mt-4 text-neutral-700 leading-7 max-w-xl">
            When markets are extremely volatile and prices are moving rapidly,
            what you need is a steady broker to keep you on the right path. Gain
            control over your investments at any time with FinTrade.
          </p>

          {/* Form sits at the bottom when there is room */}
          <div className="mt-8 lg:mt-auto bg-neutral-50 border border-neutral-200 rounded-xl p-6 sm:p-8 shadow-md">
            <div className="text-center">
              <div className="font-black text-2xl tracking-wide">FINTRADE</div>
              <div className="mt-2 text-yellow-500 text-xl" aria-hidden="true">
                ★★★★★
              </div>
              <h3 className="mt-4 text-xl sm:text-2xl font-extrabold text-neutral-900">
                Open your trading account in no time
              </h3>
            </div>

            <form className="mt-6 space-y-4">
              <input
                type="text"
                placeholder="Full name"
                className="w-full h-12 rounded-md border border-neutral-300 px-4 text-neutral-900 placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-yellow-500"
              />
              <input
                type="email"
                placeholder="Email"
                className="w-full h-12 rounded-md border border-neutral-300 px-4 text-neutral-900 placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-yellow-500"
              />
              <div className="flex gap-2">
                <select
                  className="w-28 h-12 rounded-md border border-neutral-300 px-3 text-neutral-900 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  defaultValue="+92"
                  aria-label="Country code"
                >
                  <option value="+1">+1</option>
                  <option value="+44">+44</option>
                  <option value="+92">+92</option>
                  <option value="+971">+971</option>
                </select>
                <input
                  type="tel"
                  placeholder="Phone"
                  className="flex-1 h-12 rounded-md border border-neutral-300 px-4 text-neutral-900 placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                />
              </div>
              <input
                type="password"
                placeholder="Password"
                className="w-full h-12 rounded-md border border-neutral-300 px-4 text-neutral-900 placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-yellow-500"
              />

              <button
                type="button"
                className="w-full h-12 rounded-md bg-yellow-500 hover:bg-yellow-600 text-black font-semibold"
              >
                START TRADING
              </button>

              <label className="mt-1 flex items-start gap-2 text-xs text-neutral-600">
                <input type="checkbox" className="mt-1" defaultChecked />
                <span>
                  By creating an account, you agree to our Terms and Conditions
                  and Privacy Policy. You can opt out of marketing emails at any
                  time.
                </span>
              </label>

              <p className="text-center text-sm text-red-600">
                Sorry, registration is not available in your region.
              </p>
            </form>
          </div>
        </div>

        {/* Right side: image, height matched to left via min-h on the other column */}
        <div className="flex items-end justify-end">
          <img
            src={diamondLion}
            alt="FinTrade app with lion and phone mockups"
            className="w-full max-w-[560px] max-h-[560px] h-auto object-contain select-none"
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        </div>
      </div>
    </section>
  );
}
