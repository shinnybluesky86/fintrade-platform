import TradingViewMarketOverview from "./toolswidget";
import TradingViewTimeline from "./timelinewidget";

export default function TradingTools() {
  return (
    <section className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-4 text-center">
        <h2 className="font-robotoCondensed text-3xl sm:text-4xl font-bold uppercase text-gray-900">
          TRADING TOOLS
        </h2>
        <p className="mt-3 text-gray-600 max-w-2xl mx-auto">
          Stay in the loop with advanced analytical tools! Real time prices,
          charts and daily economic events for smarter trades.
        </p>

        {/* Quotes widget */}
        <div className="mt-10">
          <TradingViewMarketOverview />
        </div>

        {/* News timeline widget */}
        <div className="mt-16">
          <TradingViewTimeline />
        </div>
      </div>
    </section>
  );
}
