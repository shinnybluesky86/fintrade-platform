import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { Users, UserCheck, BarChart3, Bell } from "lucide-react";
import { useAdminHeader } from "@/components/admin/herocontext";
import DashboardCharts from "@/components/admin/dashboard/chartsection";
import DashboardBarCharts from "@/components/admin/dashboard/barchartsection";
import ActivityTrendCharts from "@/components/admin/dashboard/activitytrend";
import TransactionWelcomeSection from "@/components/admin/dashboard/transactionlog";
import { useNavigate } from "react-router-dom";

type StatCardProps = {
  title: string;
  value: string | number;
  icon: React.ElementType;
  badgeClass: string;
  onClick?: () => void;
};

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon: Icon,
  badgeClass,
  onClick,
}) => (
  <div
    onClick={onClick}
    className={[
      "relative bg-white rounded-md shadow-sm px-4 py-3 flex items-center gap-3 overflow-hidden",
      onClick ? "cursor-pointer" : "",
    ].join(" ")}
    role={onClick ? "button" : undefined}
    tabIndex={onClick ? 0 : undefined}
    onKeyDown={(e) => {
      if (onClick && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        onClick();
      }
    }}
  >
    <span
      aria-hidden
      className={`pointer-events-none absolute left-0 inset-y-0 w-1 rounded-l-md ${badgeClass}`}
    />
    <div
      className={`h-9 w-9 rounded-md flex items-center justify-center text-white ${badgeClass}`}
    >
      <Icon className="w-5 h-5" />
    </div>
    <div>
      <div className="text-xs text-gray-500">{title}</div>
      <div className="mt-1 text-xl font-semibold text-gray-900">{value}</div>
    </div>
  </div>
);

const AdminDashboardPage: React.FC = () => {
  const { setHero } = useAdminHeader();
  const navigate = useNavigate();

  const [activeUsers, setActiveUsers] = useState<number>(0);

  // fetch from backend
  useEffect(() => {
    const fetchActiveUsers = async () => {
      try {
        const token = localStorage.getItem("adminToken"); // adjust if your auth differs
        const res = await fetch(
          `https://admin.daimondrock-ai.com/api/admin/active-users?page=1&pageSize=1`,
          {
            headers: {
              Authorization: token ? `Bearer ${token}` : "",
            },
          }
        );
        const data = await res.json();
        if (data.success) {
          setActiveUsers(data.total); // total active users (filtered by default type=live)
        }
      } catch (err) {
        console.error("Failed to fetch active users:", err);
      }
    };

    fetchActiveUsers();
  }, []);

  // KPI row
  const kpiRow = useMemo(
    () => (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Leads"
          value={0}
          icon={Users}
          badgeClass="bg-indigo-500"
        />
        <StatCard
          title="Active Users"
          value={activeUsers}
          icon={UserCheck}
          badgeClass="bg-emerald-500"
          onClick={() => navigate("/admin/active-users")}
        />
        <StatCard
          title="Open Orders"
          value={0}
          icon={BarChart3}
          badgeClass="bg-orange-500"
        />
        <StatCard
          title="Notifications"
          value={0}
          icon={Bell}
          badgeClass="bg-rose-500"
        />
      </div>
    ),
    [activeUsers, navigate]
  );

  useEffect(() => {
    setHero({
      title: "Dashboard",
      subtitle: "Welcome back, here's a summary of your activities.",
      under: kpiRow,
    });
  }, [kpiRow, setHero]);

  return (
    <>
      <DashboardCharts />
      <DashboardBarCharts />
      <ActivityTrendCharts />
      <TransactionWelcomeSection />
    </>
  );
};

export default AdminDashboardPage;
