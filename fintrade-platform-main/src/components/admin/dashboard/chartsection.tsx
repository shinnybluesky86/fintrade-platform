import type React from "react";

/** ---- Simple, dependency-free donut chart (SVG) ---- */
type Segment = { value: number; color: string };

const Donut: React.FC<{
  size?: number;
  stroke?: number;
  segments: Segment[];
  trackColor?: string;
}> = ({ size = 160, stroke = 22, segments, trackColor = "#e5e7eb" }) => {
  const total = Math.max(
    0.0001,
    segments.reduce((s, seg) => s + (Number(seg.value) || 0), 0)
  );
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  let acc = 0;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="block"
      aria-hidden
    >
      {/* track */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={trackColor}
        strokeWidth={stroke}
      />

      {/* arcs */}
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        {segments.map((seg, i) => {
          const portion = (Number(seg.value) || 0) / total;
          const dash = portion * c;
          const circle = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={stroke}
              strokeDasharray={`${dash} ${c}`}
              strokeDashoffset={-acc * c}
              strokeLinecap="butt"
            />
          );
          acc += portion;
          return circle;
        })}
      </g>
    </svg>
  );
};

/** ---- Card wrappers ---- */
const Card: React.FC<
  React.PropsWithChildren<{ title: string; className?: string }>
> = ({ title, className = "", children }) => (
  <div className={`bg-white rounded-xl shadow-lg p-4 md:p-5 ${className}`}>
    <h3 className="text-sm font-medium text-gray-700">{title}</h3>
    <div className="mt-3 flex items-center justify-center">{children}</div>
  </div>
);

const LegendDot: React.FC<{ color: string; label: string }> = ({
  color,
  label,
}) => (
  <div className="flex items-center gap-2 text-xs text-gray-600">
    <span
      className="inline-block h-2.5 w-2.5 rounded-full"
      style={{ backgroundColor: color }}
    />
    <span>{label}</span>
  </div>
);

/** ---- The section you asked for ---- */
const DashboardCharts: React.FC = () => {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Order Distribution */}
      <Card title="Order Distribution" className="min-h-[260px]">
        <div className="flex flex-col items-center">
          <Donut
            segments={[{ value: 100, color: "#2563eb" }]} // blue-600
            trackColor="#eef2ff"
          />
          <div className="mt-3">
            <LegendDot color="#2563eb" label="Commodity" />
          </div>
        </div>
      </Card>

      {/* Trading Assets */}
      <Card title="Trading Assets" className="min-h-[260px]">
        <div className="flex flex-col items-center">
          <Donut
            segments={[
              { value: 65, color: "#2563eb" }, // Silver
              { value: 35, color: "#f59e0b" }, // Gold
            ]}
            trackColor="#eef2ff"
          />
          <div className="mt-3 flex items-center gap-4">
            <LegendDot color="#2563eb" label="Silver" />
            <LegendDot color="#f59e0b" label="Gold" />
          </div>
        </div>
      </Card>
    </section>
  );
};

export default DashboardCharts;
