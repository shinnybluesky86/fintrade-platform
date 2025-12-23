import React from "react";
import Features from "@/components/cover/featuresection";
import Hero from "@/components/cover/herosection";
import ContactFloating from "@/components/cover/contactfloating";
import TradingAssets from "@/components/cover/tradingassets";
import CoverNavbar from "@/components/cover/covernav";
import TradingTools from "@/components/cover/tradingtools";
import AccountTypesSection from "@/components/cover/accounttypes_section";
import SiteFooter from "@/components/cover/sitefooter";
import LegalFooter from "@/components/cover/legalfooter";
import SteadyPlatform from "@/components/cover/platform";
import AwardWinning from "@/components/cover/awardwinning";
import Promotions from "@/components/cover/promotions";

export default function CoverPage() {
  return (
    <div className="bg-white">
      <CoverNavbar />
      <Hero />
      <Features />
      <TradingAssets />
      <TradingTools />
      <Promotions />
      <AwardWinning />
      <SteadyPlatform />
      <AccountTypesSection />
      <SiteFooter />
      <ContactFloating />
      <LegalFooter />
      <div id="trading" className="h-1" />
      <div id="markets" className="h-1" />
      <div id="knowledge" className="h-1" />
      <div id="about" className="h-1" />
    </div>
  );
}
