import type React from "react";
import { Gem } from "lucide-react"; // diamond-like icon
import { Button } from "@/components/ui/button";

const Signals: React.FC = () => {
  return (
    <div className="flex items-center justify-center min-h-screen dark:bg-black bg-gray-50">
      <div className="flex flex-col items-center text-center space-y-6">
        {/* Icon circle */}
        <div className="w-20 h-20 rounded-full flex items-center justify-center bg-neutral-800 relative">
          <Gem className="w-10 h-10 text-gray-200" />
          <span className="absolute bottom-1 right-1 w-5 h-5 flex items-center justify-center rounded-full bg-yellow-500 text-black text-xs">
            ↗
          </span>
        </div>

        {/* Title + Subtitle */}
        <div>
          <h2 className="text-xl font-semibold text-white">Join Premium</h2>
          <p className="text-gray-400 text-sm mt-2 max-w-xs">
            A total deposit of at least{" "}
            <span className="font-semibold">$5000</span>
            is required to access the content.
          </p>
        </div>

        {/* Deposit Button */}
        <Button className="bg-yellow-500 hover:bg-yellow-600 text-black font-semibold px-8 py-2 rounded-md">
          Deposit
        </Button>
      </div>
    </div>
  );
};

export default Signals;
