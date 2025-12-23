import React, { useEffect, useState, useRef, useCallback } from "react";
import { ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import tradingVid2 from "@/assets/videos/trading_vid2.mp4";

const DOT_TEXTS = [
  "LEVERAGE OF UPTO 1:400",
  "THE TIGHTEST SPREADS",
  "FAST AND SECURE WITHDRAWALS",
  "ADVANCED ANALYTICAL TOOLS",
  "REAL TIME TRADING SIGNALS",
];

const ROTATE_MS = 5000;

function AnimatedHeading({ text }: { text: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <h1
      className={[
        "font-robotoCondensed mt-3 text-2xl sm:text-4xl md:text-3xl font-extrabold leading-tight text-neutral-900",
        "transform transition-all duration-300",
        visible ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-3",
      ].join(" ")}
      aria-live="polite"
    >
      {text}
    </h1>
  );
}

export default function Hero() {
  const [activeDot, setActiveDot] = useState(4);

  const prefersReducedMotionRef = useRef(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    prefersReducedMotionRef.current = m.matches;
    const onChange = () => (prefersReducedMotionRef.current = m.matches);
    m.addEventListener("change", onChange);
    return () => m.removeEventListener("change", onChange);
  }, []);

  const timerRef = useRef<number | null>(null);
  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);
  const startTimer = useCallback(() => {
    if (prefersReducedMotionRef.current) return;
    stopTimer();
    timerRef.current = window.setInterval(() => {
      setActiveDot((p) => (p + 1) % DOT_TEXTS.length);
    }, ROTATE_MS);
  }, [stopTimer]);

  useEffect(() => {
    startTimer();
    return stopTimer;
  }, [startTimer, stopTimer]);

  useEffect(() => {
    const handleVis = () => {
      if (document.visibilityState === "hidden") stopTimer();
      else startTimer();
    };
    document.addEventListener("visibilitychange", handleVis);
    return () => document.removeEventListener("visibilitychange", handleVis);
  }, [startTimer, stopTimer]);

  const handleDotClick = (i: number) => {
    stopTimer();
    setActiveDot(i);
    startTimer();
  };

  return (
    <section className="relative overflow-x-hidden">
      {/* Full width grid removes the right gutter */}
      <div className="w-full grid lg:grid-cols-2 min-h-[78vh]">
        {/* Left column content constrained inside */}
        <div className="relative">
          <div
            className="max-w-7xl mx-auto px-14 pt-32 pb-12 sm:pt-36 md:pt-32 lg:pt-40 xl:pt-40 xl:pb-32"
            onMouseEnter={stopTimer}
            onMouseLeave={startTimer}
          >
            <p className="font-robotoCondensed text-[16px] font-semibold tracking-wide text-neutral-900">
              A WORLD OF ENDLESS OPPORTUNITIES WITH FINTRADE
            </p>

            <AnimatedHeading key={activeDot} text={DOT_TEXTS[activeDot]} />

            <div
              className="mt-4 flex items-center gap-3"
              role="group"
              aria-label="Trading highlights"
            >
              {[0, 1, 2, 3, 4].map((i) => {
                const isActive = activeDot === i;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleDotClick(i)}
                    aria-label={DOT_TEXTS[i]}
                    className={[
                      "inline-block rounded-full transition-all duration-300",
                      "h-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-500",
                      isActive ? "w-10 bg-yellow-500" : "w-2 bg-neutral-300",
                    ].join(" ")}
                  />
                );
              })}
            </div>

            <p className="mt-6 text-neutral-900 leading-8 max-w-[52ch]">
              FinTrade provides the right tools to fully support traders of all
              levels. In addition to the advanced platforms, enjoy daily market
              analysis, trading signals, comprehensive educational materials,
              trading sessions with the most important experts and much more.
            </p>

            <div className="mt-8">
              <Link
                to="/signup"
                className="font-Roboto inline-flex items-center justify-center px-4 sm:px-8 py-2 text-xl font-semibold rounded-sm bg-yellow-500 hover:bg-yellow-600 text-black"
              >
                START TRADING
              </Link>
            </div>

            <div className="mt-10 flex items-center gap-3 text-md text-neutral-900">
              <span className="inline-flex w-9 h-9 rounded-lg border border-neutral-200 items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-yellow-600" />
              </span>
              <span>Regulated by the FSA, license number: SD034</span>
            </div>
          </div>
        </div>

        {/* Right column video full bleed */}
        <div className="relative hidden lg:block">
          <video
            className="absolute inset-0 w-full h-full object-cover"
            src={tradingVid2}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-black/15 to-transparent pointer-events-none" />
        </div>
      </div>
    </section>
  );
}
