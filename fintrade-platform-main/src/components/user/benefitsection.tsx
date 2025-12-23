import React from "react";
import { Send } from "lucide-react";
import benefitsImg from "@/assets/images/edited_uparrow.png";

export default function BenefitsSection() {
  return (
    <section className="bg-white">
      <div className="max-w-7xl mx-auto p-16 lg:p-24">
        <div className="grid lg:grid-cols-[1fr,1.5fr] gap-12 items-center">
          <div className="max-w-lg">
            <h1 className="font-robotoCondensed text-3xl sm:text-4xl font-extrabold text-black leading-tight">
              IGNITE YOUR TRADING JOURNEY <br /> WITH UNBEATABLE PROMOTIONS
            </h1>
            <p className="mt-4 text-neutral-700 leading-7">
              We are thrilled to present our exclusive promotions that will
              supercharge your trading journey and help you achieve
              extraordinary results.
            </p>
            <a
              href="https://t.me/yourchannel"
              className="mt-6 inline-flex items-center gap-2 px-5 py-3 border border-sky-500 text-sky-600 hover:bg-sky-50 rounded-md font-medium text-[15px]"
            >
              <Send size={18} /> OUR TELEGRAM PROMOTIONS
            </a>
          </div>

          <div className="flex items-center justify-center min-h-[260px] sm:min-h-[320px] md:min-h-[380px]">
            <img
              src={benefitsImg}
              alt="Our Benefits"
              className="w-[50vw] h-[70vh] object-contain"
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </div>
        </div>

        <div className="mt-12">
          <div className="font-robotoCondensed bg-white shadow rounded-lg px-6 py-5 border border-gray-200">
            <h3 className="text-lg font-bold text-black">0% OVERNIGHT FEES</h3>
            <p className="text-neutral-700 text-sm mt-1">
              Offer begins once you open your first position, and lasts for 7
              days
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
