import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  LineChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Line,
} from "recharts";
import { Search, RefreshCw } from "lucide-react";

// Base allocation data
const allocationData = [
  { name: "Forex", value: 0, color: "#facc15" },
  { name: "Commodities", value: 0, color: "#a855f7" },
  { name: "Indices", value: 0, color: "#22c55e" },
  { name: "Arabian Markets", value: 0, color: "#ef4444" },
  { name: "Stocks", value: 0, color: "#3b82f6" },
  { name: "Crypto", value: 0, color: "#f97316" },
  { name: "ETF", value: 0, color: "#10b981" },
];

// Fallback when all values are zero
const getChartData = (isDark: boolean) => {
  const total = allocationData.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) {
    return [{ name: "empty", value: 1, color: isDark ? "#1f2937" : "#e5e7eb" }];
  }
  return allocationData;
};

// Performance baseline chart
const performanceData = [
  { name: "Start", value: 0 },
  { name: "End", value: 0 },
];

const Portfolio: React.FC = () => {
  const [isDark, setIsDark] = useState(false);

  // Track theme toggles by watching the html class
  useEffect(() => {
    const root = document.documentElement;
    const update = () => setIsDark(root.classList.contains("dark"));
    update();
    const obs = new MutationObserver(update);
    obs.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  const gridStroke = isDark ? "#333333" : "#e5e7eb";
  const axisStroke = isDark ? "#9ca3af" : "#6b7280";
  const lineStroke = isDark ? "#ffffff" : "#111827";

  const chartData = useMemo(() => getChartData(isDark), [isDark]);

  return (
    <div className="flex min-h-screen bg-white text-neutral-900 dark:bg-black dark:text-white">
      {/* Left Tabs */}
      <div className="w-44 border-r border-neutral-200 dark:border-neutral-800 p-4 space-y-3">
        <button className="w-full text-left px-3 py-2 rounded-r bg-yellow-500/20 border-l-4 border-yellow-500 text-yellow-700 dark:text-yellow-500 font-semibold">
          Portfolio
        </button>

        {/* Inactive tabs */}
        <button className="w-full text-left px-3 py-2 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-gray-300">
          Trading Journal
        </button>
        <button className="w-full text-left px-3 py-2 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-gray-300">
          Calendar
        </button>
        <div className="mt-6 text-sm text-neutral-600 dark:text-gray-400 border border-neutral-200 dark:border-neutral-800 p-2 rounded">
          <p>Data reflects GMT plus 3 time zone server time</p>
        </div>
      </div>

      {/* Center Content */}
      <div className="flex-1 p-6 space-y-6">
        {/* Top Info Box */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 rounded flex items-center">
          <span className="font-semibold">Portfolio</span>
          <span className="text-neutral-600 dark:text-gray-400 ml-2">
            Explore your open orders by market
          </span>
          <RefreshCw className="w-5 h-5 text-neutral-500 dark:text-gray-400 ml-auto cursor-pointer hover:text-neutral-800 dark:hover:text-white" />
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="flex flex-col gap-6">
            {/* Trades Source Ratio */}
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 rounded h-fit">
              <h3 className="font-semibold mb-2 flex items-center gap-2">
                Trades source ratio{" "}
                <span className="text-neutral-500 dark:text-gray-400 text-sm">
                  ⓘ
                </span>
              </h3>
              <div className="h-2 w-full bg-neutral-200 dark:bg-neutral-800 rounded">
                <div className="h-2 bg-yellow-500 rounded w-0"></div>
              </div>
              <div className="mt-2 flex justify-between text-sm text-neutral-600 dark:text-gray-400">
                <span>
                  0 percent{" "}
                  <span className="text-yellow-600 dark:text-yellow-500 cursor-pointer">
                    Discover Social
                  </span>
                </span>
                <span>0 percent Self</span>
              </div>
            </div>

            {/* Trades Allocation */}
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 rounded flex flex-col items-center">
              <h3 className="font-semibold mb-4">Trades Allocation</h3>

              <div className="relative w-full h-[200px] flex items-center justify-center">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={2}
                      stroke="transparent"
                    >
                      {chartData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          className="fill-neutral-600 dark:fill-white"
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>

                <div className="absolute text-center">
                  <p className="text-2xl font-bold">0</p>
                  <p className="text-sm text-neutral-600 dark:text-gray-400">
                    Open Trades
                  </p>
                </div>
              </div>

              <ul className="mt-4 text-sm text-neutral-600 dark:text-gray-400 w-full">
                {allocationData.map((item) => (
                  <li
                    key={item.name}
                    className="flex justify-between items-center border-b border-neutral-200 dark:border-neutral-800 last:border-b-0 py-1"
                  >
                    <div className="flex items-center gap-2">
                      <span style={{ color: item.color }}>■</span>
                      <span>{item.name}</span>
                    </div>
                    <span>0 percent</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column */}
          <div className="col-span-2 flex flex-col gap-6">
            {/* Performance */}
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 rounded relative">
              <h3 className="font-semibold mb-2">Performance</h3>

              {/* Legend */}
              <div className="flex items-center justify-between text-sm mb-4 whitespace-nowrap">
                <div className="flex items-center gap-1">
                  <span className="inline-block w-3 h-3 bg-yellow-400"></span>
                  <span>Forex</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="inline-block w-3 h-3 bg-purple-400"></span>
                  <span>Commodities</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="inline-block w-3 h-3 bg-green-500"></span>
                  <span>Indices</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="inline-block w-3 h-3 bg-red-500"></span>
                  <span>Arabian Markets</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="inline-block w-3 h-3 bg-blue-400"></span>
                  <span>Stocks</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="inline-block w-3 h-3 bg-orange-500"></span>
                  <span>Crypto</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="inline-block w-3 h-3 bg-teal-400"></span>
                  <span>ETF</span>
                </div>
              </div>

              {/* Chart */}
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={performanceData}>
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                    <XAxis dataKey="name" stroke={axisStroke} hide />
                    <YAxis stroke={axisStroke} domain={[-5000, 5000]} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke={lineStroke}
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center text-neutral-600 dark:text-gray-400 pointer-events-none">
                  No records found
                </div>
              </div>
            </div>

            {/*Trades Box */}
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-6 rounded flex flex-col items-center justify-center">
              <Search className="w-8 h-8 text-neutral-500 dark:text-gray-400 mb-2" />
              <p className="text-neutral-600 dark:text-gray-400 mb-2">
                No records found
              </p>
              <p className="text-neutral-500 dark:text-gray-500 text-sm">
                No open trades
              </p>
              <Button className="mt-4 bg-yellow-500 hover:bg-yellow-600 text-black font-semibold">
                Start Trade
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Filters */}
      <div className="w-44 border-l border-neutral-200 dark:border-neutral-800 p-6">
        <h3 className="font-semibold mb-4">Filters</h3>
        <p className="text-neutral-700 dark:text-gray-300 text-sm mb-2">
          Trade source
        </p>
        <div className="text-neutral-700 dark:text-gray-300 space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="source"
              defaultChecked
              className="accent-yellow-500"
            />
            All
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="source" className="accent-yellow-500" />
            Self
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="source" className="accent-yellow-500" />
            Social
          </label>
        </div>
      </div>
    </div>
  );
};

export default Portfolio;
