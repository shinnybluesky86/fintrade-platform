import React from "react";
import globe from "@/assets/images/globe2.jpg";

export default function PossibilitiesSection() {
  return (
    <section className="bg-white py-16">
      <div className="max-w-6xl mx-auto px-4 text-center">
        {/* Heading */}
        <img src={globe} alt="Possibilities" className="mx-auto w-40 md:w-52" />
        <h2 className="font-robotoCondensed mt-6 text-2xl sm:text-3xl font-extrabold text-gray-900">
          A WORLD OF NEW POSSIBILITIES
        </h2>

        {/* Steps */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6">
          {/* 1 */}
          <div className="rounded-xl bg-white shadow-md p-5 sm:p-6 flex flex-col items-center text-center">
            <h3 className="font-robotoCondensed text-6xl sm:text-7xl font-extrabold text-yellow-600 leading-none">
              1
            </h3>
            <p className="font-robotoCondensed mt-2 text-base font-semibold">
              OPEN AN ACCOUNT
            </p>
            <p className="mt-1.5 text-gray-600 text-sm leading-6 max-w-[28ch] mx-auto">
              Register your new account easily within several minutes via our
              website.
            </p>
          </div>

          {/* 2 */}
          <div className="rounded-xl bg-white shadow-md p-5 sm:p-6 flex flex-col items-center text-center">
            <h3 className="font-robotoCondensed text-6xl sm:text-7xl font-extrabold text-yellow-600 leading-none">
              2
            </h3>
            <p className="font-robotoCondensed mt-2 text-base font-semibold">
              FUND YOUR ACCOUNT
            </p>
            <p className="mt-1.5 text-gray-600 text-sm leading-6 max-w-[28ch] mx-auto">
              Use a variety of methods to make a deposit, including credit and
              debit cards.
            </p>
          </div>

          {/* 3 */}
          <div className="rounded-xl bg-white shadow-md p-5 sm:p-6 flex flex-col items-center text-center">
            <h3 className="font-robotoCondensed text-6xl sm:text-7xl font-extrabold text-yellow-600 leading-none">
              3
            </h3>
            <p className="font-robotoCondensed mt-2 text-base font-semibold">
              START TRADING
            </p>
            <p className="mt-1.5 text-gray-600 text-sm leading-6 max-w-[28ch] mx-auto">
              Get started with our world class platform, trading tools and
              helpful support team.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
