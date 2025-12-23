import React from "react";
import BenefitsSection from "@/components/user/benefitsection";
import PromotionsSection from "@/components/user/promotions";
import SeasonalPromotions from "@/components/user/seasonal";

export default function Benefits() {
  return (
    <div className="bg-white min-h-screen">
      {/* Top Section + Benefits Card */}
      <BenefitsSection />

      {/* Promotions Section */}
      <PromotionsSection />

      {/* Seasonal Promotions Section */}
      <SeasonalPromotions />
    </div>
  );
}
