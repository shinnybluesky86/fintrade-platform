import React, { useEffect, useRef, memo } from "react";

function TradingViewTimeline() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;

    // clear on re-render
    container.current.innerHTML = "";

    const script = document.createElement("script");
    script.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-timeline.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = `
      {
        "displayMode": "regular",
        "feedMode": "all_symbols",
        "colorTheme": "light",
        "isTransparent": false,
        "locale": "en",
        "width": "100%",
        "height": 550
      }`;
    container.current.appendChild(script);
  }, []);

  return (
    <div className="tradingview-widget-container" ref={container}>
      <div className="tradingview-widget-container__widget" />
      <div className="tradingview-widget-copyright">
        <a
          href="https://www.tradingview.com/news-flow/?priority=top_stories"
          rel="noreferrer noopener nofollow"
          target="_blank"
        >
          <span className="blue-text">Top stories by TradingView</span>
        </a>
      </div>
    </div>
  );
}

export default memo(TradingViewTimeline);
