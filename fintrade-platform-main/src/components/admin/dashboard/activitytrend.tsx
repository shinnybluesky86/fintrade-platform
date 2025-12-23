// src/components/admin/dashboard/barchartsection.tsx
import type React from "react";
import { useMemo, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
  type ChartOptions,
} from "chart.js";
import { Line } from "react-chartjs-2";
import {
  ShieldCheck,
  Headphones,
  AlertTriangle,
  ChevronRight,
} from "lucide-react";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

type Range = "today" | "week" | "month";

const chartOptions: ChartOptions<"line"> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: { intersect: false, mode: "index" },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: "#6b7280" }, // gray-500
    },
    y: {
      beginAtZero: true,
      grid: { color: "rgba(107,114,128,0.15)" },
      ticks: { color: "#6b7280", stepSize: 20 },
    },
  },
  elements: {
    line: { tension: 0.35, borderWidth: 2 },
    point: { radius: 0, hoverRadius: 3 },
  },
};

function useChartData(range: Range) {
  return useMemo(() => {
    if (range === "today") {
      const labels = [
        "09:00",
        "11:00",
        "13:00",
        "15:00",
        "17:00",
        "19:00",
        "21:00",
      ];
      return {
        labels,
        datasets: [
          {
            label: "Deposits",
            data: [15, 24, 32, 28, 40, 55, 60],
            borderColor: "#2563EB", // blue-600
            backgroundColor: "rgba(37, 99, 235, 0.15)",
            fill: true,
          },
          {
            label: "Withdrawals",
            data: [12, 18, 20, 22, 30, 42, 48],
            borderColor: "#EC4899", // pink-500
            backgroundColor: "rgba(236, 72, 153, 0.12)",
            fill: true,
          },
        ],
      };
    }

    if (range === "month") {
      const labels = Array.from({ length: 12 }, (_, i) => `W${i + 1}`);
      return {
        labels,
        datasets: [
          {
            label: "Deposits",
            data: [40, 38, 48, 55, 62, 70, 66, 72, 78, 82, 90, 95],
            borderColor: "#2563EB",
            backgroundColor: "rgba(37, 99, 235, 0.15)",
            fill: true,
          },
          {
            label: "Withdrawals",
            data: [22, 24, 28, 30, 36, 44, 42, 50, 58, 64, 72, 80],
            borderColor: "#EC4899",
            backgroundColor: "rgba(236, 72, 153, 0.12)",
            fill: true,
          },
        ],
      };
    }

    // week (default)
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return {
      labels,
      datasets: [
        {
          label: "Deposits",
          data: [18, 60, 35, 95, 70, 92, 100],
          borderColor: "#2563EB",
          backgroundColor: "rgba(37, 99, 235, 0.15)",
          fill: true,
        },
        {
          label: "Withdrawals",
          data: [25, 22, 18, 45, 60, 85, 95],
          borderColor: "#EC4899",
          backgroundColor: "rgba(236, 72, 153, 0.12)",
          fill: true,
        },
      ],
    };
  }, [range]);
}

const SegBtn: React.FC<{
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}> = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={[
      "px-2.5 py-1 text-xs rounded-md transition",
      active
        ? "bg-indigo-600 text-white"
        : "bg-gray-100 text-gray-700 hover:bg-gray-200",
    ].join(" ")}
  >
    {children}
  </button>
);

export default function ActivityTrendCharts() {
  const [range, setRange] = useState<Range>("week");
  const data = useChartData(range);

  return (
    <section className="mt-6 grid grid-cols-1 xl:grid-cols-3 gap-5">
      {/* Activity Trend (spans 2 cols on xl) */}
      <div className="xl:col-span-2 bg-white rounded-xl shadow-lg border border-gray-100 p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="text-sm text-gray-700 font-medium">
              Activity Trend
            </div>
            <div className="text-xs text-gray-400 -mt-0.5">
              Deposits vs Withdrawals
            </div>
          </div>
          <div className="flex items-center gap-1">
            <SegBtn
              active={range === "today"}
              onClick={() => setRange("today")}
            >
              Today
            </SegBtn>
            <SegBtn active={range === "week"} onClick={() => setRange("week")}>
              Week
            </SegBtn>
            <SegBtn
              active={range === "month"}
              onClick={() => setRange("month")}
            >
              Month
            </SegBtn>
          </div>
        </div>
        <div className="h-64 sm:h-72">
          <Line data={data} options={chartOptions} />
        </div>
      </div>

      {/* Pending Actions */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-4">
        <div className="text-sm text-gray-700 font-medium mb-3">
          Pending Actions
        </div>

        <ul className="space-y-3">
          <li>
            <button className="w-full flex items-center justify-between rounded-lg border border-gray-100 hover:bg-gray-50 px-3 py-2 transition">
              <div className="flex items-center gap-3 py-4">
                <span className="h-8 w-8 rounded-md bg-indigo-100 text-indigo-600 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div className="text-left">
                  <div className="text-sm text-gray-800">KYC Verification</div>
                  <div className="text-xs text-gray-500">
                    15 pending, 3 rejected
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
          </li>

          <li>
            <button className="w-full flex items-center justify-between rounded-lg border border-gray-100 hover:bg-gray-50 px-3 py-2 transition">
              <div className="flex items-center gap-3 py-4">
                <span className="h-8 w-8 rounded-md bg-amber-100 text-amber-600 flex items-center justify-center">
                  <Headphones className="w-4 h-4" />
                </span>
                <div className="text-left">
                  <div className="text-sm text-gray-800">Support Tickets</div>
                  <div className="text-xs text-gray-500">8 open, 23 new</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
          </li>

          <li>
            <button className="w-full flex items-center justify-between rounded-lg border border-gray-100 hover:bg-gray-50 px-3 py-2 transition">
              <div className="flex items-center gap-3 py-4">
                <span className="h-8 w-8 rounded-md bg-rose-100 text-rose-600 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <div className="text-left">
                  <div className="text-sm text-gray-800">System Alerts</div>
                  <div className="text-xs text-gray-500">2 critical alerts</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
          </li>
        </ul>
      </div>
    </section>
  );
}
