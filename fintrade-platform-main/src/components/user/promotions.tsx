import React from "react";
import bitcoin from "@/assets/images/bitcoin.png";
import zeroPercent from "@/assets/images/0percent.png";
import diamondAI from "@/assets/images/diamond_ai.png";

const PROMOTIONS = {
  cashback: {
    title: (
      <>
        Cash Back <span className="text-yellow-500">Extravaganza</span>
      </>
    ),
    description: (
      <>
        As part of rewarding our traders for their loyalty and success, we’re
        thrilled to unveil our exclusive Cash Back program.
        <br />
        <br />
        <span className="font-semibold">
          Traders with Gold, Platinum or Diamond accounts
        </span>{" "}
        have the opportunity to earn cash back on every trade.
        <br />
        <br />
        This offer is valid on selected assets and is credited on a biweekly
        basis. At the end of each cycle, your trading account will be credited
        with cash. The higher the trading volume is, the more cash you receive.
      </>
    ),
    footer: { minSize: "$10,000", link: "#" },
    image: bitcoin,
  },
  others: [
    {
      title: (
        <>
          0% Overnight Fees for <span className="text-yellow-500">7 days</span>
        </>
      ),
      description: (
        <>
          We are committed to providing you with the most rewarding and hassle
          free trading experience. That’s why we offer 0% overnight fees for
          your first week. Trade with peace of mind knowing overnight positions
          won’t incur extra charges.
          <br />
          <br />
          Offer begins once you open your first position, and lasts for 7 days.
        </>
      ),
      footer: { link: "#" },
      dark: true,
      image: zeroPercent,
    },
    {
      title: "LEARN FROM THE BEST!",
      description: (
        <>
          Our extraordinary partnership with{" "}
          <span className="font-semibold">Traders Academy</span> grants you
          access to webinars, tutorials, expert insights, and courses. Once you
          open an account, you’ll get free access to resources that help you
          continuously grow and evolve as a trader.
        </>
      ),
      footer: { link: "#" },
      dark: false,
      image: diamondAI,
    },
  ],
};

export default function PromotionsSection() {
  return (
    <div className="bg-white py-4">
      <div className="max-w-7xl mx-auto px-4 space-y-12">
        <div className="grid lg:grid-cols-2 gap-8 items-center bg-gray-50 rounded-lg shadow overflow-hidden">
          <div className="p-8 md:p-12">
            <h2 className="font-robotoCondensed text-3xl font-extrabold text-black">
              {PROMOTIONS.cashback.title}
            </h2>
            <p className="mt-4 text-neutral-700 leading-relaxed">
              {PROMOTIONS.cashback.description}
            </p>
            <p className="text-sm font-semibold mt-6">
              Minimum account size: {PROMOTIONS.cashback.footer.minSize}
            </p>
            <a
              href={PROMOTIONS.cashback.footer.link}
              className="text-sm text-neutral-600 underline mt-1 block"
            >
              Terms and Conditions
            </a>
          </div>

          <div className="flex justify-center lg:justify-end">
            <img
              src={PROMOTIONS.cashback.image}
              alt="Cash Back"
              className="w-72 sm:w-80 md:w-[28rem] lg:w-[32rem] object-contain block"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {PROMOTIONS.others.map((item, idx) => (
            <div
              key={idx}
              className={`rounded-lg h-full flex flex-col justify-between px-10 py-8 ${
                item.dark
                  ? "bg-gradient-to-b from-neutral-900 to-neutral-800 text-white"
                  : "bg-white text-black border border-gray-200"
              }`}
            >
              <div>
                <h3 className="font-robotoCondensed text-3xl font-extrabold">
                  {item.title}
                </h3>
                <p
                  className={`mt-6 leading-relaxed ${
                    item.dark ? "text-neutral-300" : "text-neutral-700"
                  }`}
                >
                  {item.description}
                </p>
              </div>

              <div className="mt-6 text-center">
                <img
                  src={item.image}
                  alt={typeof item.title === "string" ? item.title : "Promo"}
                  className="w-64 sm:w-72 md:w-80 lg:w-96 mx-auto object-contain rounded-xl shadow"
                />
                <a
                  href={item.footer?.link}
                  className={`text-sm underline mt-3 block ${
                    item.dark ? "text-neutral-300" : "text-neutral-600"
                  }`}
                >
                  Terms and Conditions
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
