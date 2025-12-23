import React from "react";
import uparrow from "@/assets/images/uparrow.png";
import forexImg from "@/assets/images/coins.png";
import cfdImg from "@/assets/images/trade_microscope.png";
import commoditiesImg from "@/assets/images/coins2.png";
import stocksImg from "@/assets/images/currencies_phone.png";
import cryptoImg from "@/assets/images/bitcoin.png";

const ASSETS = [
  { name: "FOREX", image: forexImg },
  { name: "INDICES", image: uparrow },
  { name: "CFD", image: cfdImg },
  { name: "COMMODITIES", image: commoditiesImg },
  { name: "STOCKS", image: stocksImg },
  { name: "CRYPTO", image: cryptoImg },
];

export default function TradingAssets() {
  return (
    <section className="relative bg-white py-16">
      <div className="max-w-7xl mx-auto px-6 text-center">
        <h2 className="font-robotoCondensed text-3xl sm:text-4xl font-extrabold text-gray-900">
          TRADING ASSETS
        </h2>
        <p className="mt-4 text-gray-600 max-w-3xl mx-auto">
          FinTrade provides access to over 600 trading instruments from a
          variety of asset classes. Select your favorite class and trade on a
          wide selection of assets to achieve your investment goals in no time.
        </p>

        <div className="mt-12 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6">
          {ASSETS.map((a) => (
            <div
              key={a.name}
              className="bg-white rounded shadow-md transition overflow-hidden"
            >
              <div className="h-30 sm:h-44 md:h-25">
                <img
                  src={a.image}
                  alt={a.name}
                  className="w-full h-full object-cover block"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              <h3 className="px-4 py-3 font-robotoCondensed text-lg font-bold text-gray-900 text-center">
                {a.name}
              </h3>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
