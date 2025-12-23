import type React from "react";

/* ---------- tiny, dependency-free bar chart ---------- */
type BarDatum = { label: string; value: number; color?: string };

type MiniBarChartProps = {
  data: BarDatum[];
  /** px height of the chart area (not including padding on the card) */
  height?: number;
  /** left/right padding inside the SVG */
  padX?: number;
};

const MiniBarChart: React.FC<MiniBarChartProps> = ({
  data,
  height = 140,
  padX = 24,
}) => {
  const max = Math.max(1, ...data.map((d) => d.value));
  const width = 360; // logical width; container will scale
  const innerW = width - padX * 2;
  const gap = 18;
  const barW = Math.max(10, (innerW - gap * (data.length - 1)) / data.length);
  const baseline = height - 24; // room for labels

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-[180px] select-none"
      aria-hidden
    >
      {/* faint baseline */}
      <line
        x1={padX}
        y1={baseline}
        x2={width - padX}
        y2={baseline}
        stroke="#E5E7EB"
        strokeWidth={1}
      />
      {data.map((d, i) => {
        const h = Math.max(2, (d.value / max) * (baseline - 16));
        const x = padX + i * (barW + gap);
        const y = baseline - h;
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={barW}
              height={h}
              rx={6}
              fill={d.color || "#3B82F6"}
            />
            <text
              x={x + barW / 2}
              y={baseline + 14}
              textAnchor="middle"
              fontSize="10"
              fill="#6B7280"
            >
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

/* ---------- card shell ---------- */
const ChartCard: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
    <div className="text-sm text-gray-600 mb-2">{title}</div>
    {children}
  </div>
);

/* ---------- section exported to your Dashboard ---------- */
const DashboardBarCharts: React.FC = () => {
  const browser = [
    { label: "Mon", value: 48, color: "#3B82F6" }, // blue
    { label: "Tue", value: 8, color: "#10B981" }, // green
    { label: "Wed", value: 4, color: "#F59E0B" }, // amber
  ];

  const os = [
    { label: "Mon", value: 44, color: "#3B82F6" },
    { label: "Tue", value: 8, color: "#6B7280" }, // gray
    { label: "Wed", value: 9, color: "#F59E0B" },
    { label: "Thu", value: 13, color: "#10B981" },
  ];

  const country = [
    { label: "Mon", value: 50, color: "#EF4444" }, // red
    { label: "Tue", value: 41, color: "#3B82F6" }, // blue
    { label: "Wed", value: 29, color: "#10B981" }, // green
    { label: "Thu", value: 21, color: "#F59E0B" }, // amber
    { label: "Fri", value: 12, color: "#6366F1" }, // indigo
  ];

  return (
    <section className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5 text-center font-semibold text-black">
      <ChartCard title="Login by Browser">
        <MiniBarChart data={browser} />
      </ChartCard>

      <ChartCard title="Login by OS">
        <MiniBarChart data={os} />
      </ChartCard>

      <ChartCard title="Login by Country">
        <MiniBarChart data={country} />
      </ChartCard>
    </section>
  );
};

export default DashboardBarCharts;
