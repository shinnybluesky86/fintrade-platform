// src/components/cover/TradingViewMarketOverview.tsx
import React, { useEffect, useRef, memo } from "react";

function TradingViewMarketOverview() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;

    // Clear on hot reload
    container.current.innerHTML = "";

    // Create custom market overview without external tracking
    const overviewContainer = document.createElement("div");
    overviewContainer.className = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4";
    overviewContainer.style.cssText = `
      background: #f8f9fa;
      border-radius: 8px;
      min-height: 400px;
    `;

    const marketData = [
      { title: "Indices", items: [
        { symbol: "S&P 500", price: "4,567.89", change: "+23.45", changePercent: "+0.52%" },
        { symbol: "NASDAQ", price: "14,234.56", change: "+67.89", changePercent: "+0.48%" },
        { symbol: "DOW", price: "35,123.45", change: "+123.67", changePercent: "+0.35%" },
        { symbol: "FTSE 100", price: "7,456.78", change: "-12.34", changePercent: "-0.17%" },
      ]},
      { title: "Forex", items: [
        { symbol: "EUR/USD", price: "1.0613", change: "+0.0012", changePercent: "+0.11%" },
        { symbol: "GBP/USD", price: "1.2543", change: "-0.0008", changePercent: "-0.06%" },
        { symbol: "USD/JPY", price: "149.85", change: "+0.15", changePercent: "+0.10%" },
        { symbol: "AUD/USD", price: "0.6534", change: "+0.0023", changePercent: "+0.35%" },
      ]},
      { title: "Commodities", items: [
        { symbol: "Gold", price: "2,034.50", change: "+12.30", changePercent: "+0.61%" },
        { symbol: "Silver", price: "24.56", change: "+0.23", changePercent: "+0.95%" },
        { symbol: "Oil", price: "78.45", change: "-1.23", changePercent: "-1.54%" },
        { symbol: "Copper", price: "3.89", change: "+0.05", changePercent: "+1.30%" },
      ]},
    ];

    marketData.forEach((section) => {
      const sectionDiv = document.createElement("div");
      sectionDiv.className = "bg-white rounded-lg p-4 shadow-sm";
      
      const title = document.createElement("h3");
      title.textContent = section.title;
      title.className = "font-semibold text-lg mb-3 text-gray-800";
      
      sectionDiv.appendChild(title);
      
      section.items.forEach((item) => {
        const itemDiv = document.createElement("div");
        itemDiv.className = "flex justify-between items-center py-2 border-b border-gray-100 last:border-b-0";
        
        const symbol = document.createElement("span");
        symbol.textContent = item.symbol;
        symbol.className = "font-medium text-gray-700";
        
        const priceContainer = document.createElement("div");
        priceContainer.className = "text-right";
        
        const price = document.createElement("div");
        price.textContent = item.price;
        price.className = "font-semibold text-gray-900";
        
        const change = document.createElement("div");
        change.textContent = `${item.change} (${item.changePercent})`;
        const isPositive = item.change.startsWith('+');
        change.className = `text-sm ${isPositive ? 'text-green-600' : 'text-red-600'}`;
        
        priceContainer.appendChild(price);
        priceContainer.appendChild(change);
        
        itemDiv.appendChild(symbol);
        itemDiv.appendChild(priceContainer);
        sectionDiv.appendChild(itemDiv);
      });
      
      overviewContainer.appendChild(sectionDiv);
    });

    container.current.appendChild(overviewContainer);
  }, []);

  return (
    <div className="tradingview-widget-container" ref={container}>
      <div className="tradingview-widget-container__widget" />
    </div>
  );
}

export default memo(TradingViewMarketOverview);
