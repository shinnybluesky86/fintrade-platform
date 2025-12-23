import React from "react";
import { Gem } from "lucide-react";

export default function Unlock() {
  return (
    <div className="min-h-screen bg-white text-neutral-900 dark:bg-black dark:text-white flex justify-center px-6">
      <div className="max-w-6xl w-full grid lg:grid-cols-2 gap-2 items-center">
        <div>
          <h1 className="font-robotoCondensed text-3xl sm:text-3xl font-bold mb-4">
            Unlock Access analyst views
          </h1>
          <p className="text-neutral-600 dark:text-gray-400 mb-8 max-w-md">
            Drive confident decisions with simple, actionable trading plans.
          </p>
          <button className="bg-yellow-500 hover:bg-yellow-600 text-black font-semibold px-8 py-3 rounded-md transition-colors">
            Deposit Now
          </button>
        </div>

        <div className="relative flex flex-col items-center justify-center">
          <div className="absolute inset-0 flex items-center justify-center blur-md opacity-40 pointer-events-none">
            <img
              src="/landing/premium-bg.png"
              alt="Premium content preview"
              className="w-[420px] h-auto object-cover rounded-lg"
            />
          </div>

          <div className="relative z-10 flex flex-col items-center">
            {/* Icon circle kept identical in light and dark */}
            <div className="w-20 h-20 rounded-full flex items-center justify-center bg-neutral-800 relative">
              <Gem className="w-10 h-10 text-gray-200" />
              <span className="absolute bottom-1 right-1 w-5 h-5 flex items-center justify-center rounded-full bg-yellow-500 text-black text-xs">
                ↗
              </span>
            </div>

            <p className="mt-4 text-neutral-700 dark:text-gray-300 text-sm sm:text-base max-w-xs text-center">
              Enjoy premium content by funding your account.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
