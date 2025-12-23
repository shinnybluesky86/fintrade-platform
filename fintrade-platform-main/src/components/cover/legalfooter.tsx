import React from "react";
import { Facebook, Instagram, X } from "lucide-react";

export default function LegalFooter() {
  return (
    <footer className="bg-neutral-100">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Social row */}
        <div className="flex items-center gap-4">
          <a
            href="#"
            aria-label="X"
            className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center"
          >
            <X size={16} />
          </a>
          <a
            href="#"
            aria-label="Facebook"
            className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center"
          >
            <Facebook size={16} />
          </a>
          <a
            href="#"
            aria-label="Instagram"
            className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center"
          >
            <Instagram size={16} />
          </a>
        </div>

        <div className="mt-8 text-center text-sm leading-7 text-neutral-700">
          <p className="font-medium">
            Secured By SSL. Copyright © FinTrade. All rights reserved. 2024
          </p>

          <p className="mt-6">
            Company Information. This website is operated by Smarttool Trading
            SC Limited, a Seychelles investment firm, authorised and regulated
            by the Financial Services Authority of Seychelles with license
            number SD034. Smarttool Trading SC Limited is located at F20, 1st
            Floor, Eden Plaza, Eden Island, Republic of Seychelles.
          </p>

          <p className="mt-4">
            Smarttool Trading SC Limited and Redpine Capital Limited belong to
            the same Group of Companies. Redpine company number is 393695 and
            main offices are at Vasili Michaelidi 21 to 23, Areti Tower, 2nd
            Floor, 3026, Limassol, Cyprus.
          </p>

          <p className="mt-4">
            Risk warning. Contracts for difference CFDs are complex financial
            products with speculative character. Trading CFDs involves
            significant risks of loss of capital. Trading CFDs, which is a
            marginal product, may result in the loss of your entire balance.
            Remember that leverage in CFDs can work both to your advantage and
            disadvantage. CFDs traders do not own, or have any rights to, the
            underlying assets. Trading CFDs is not appropriate for all
            investors. Past performance does not constitute a reliable indicator
            of future performance. Future forecasts do not constitute a reliable
            indicator of future performance. Before deciding to trade, you
            should carefully consider your investment objectives, level of
            experience and risk tolerance. You should not deposit more than you
            are prepared to lose. Please ensure you fully understand the risk
            associated with the product envisaged and seek independent advice if
            necessary. Please read our Risk Disclosure document.
          </p>

          <p className="mt-4">
            Regional Restrictions. Smarttool Trading SC Limited does not offer
            services within the European Economic Area as well as in certain
            other jurisdictions such as the USA, British Columbia, Canada and
            some other regions.
          </p>

          <p className="mt-4">
            Smarttool Trading SC Limited does not issue advice, recommendations
            or opinions in relation to acquiring, holding or disposing of any
            financial product. Smarttool Trading SC Limited is not a financial
            adviser.
          </p>
        </div>
      </div>
    </footer>
  );
}
