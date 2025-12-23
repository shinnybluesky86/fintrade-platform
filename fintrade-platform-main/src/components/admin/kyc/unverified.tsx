import type React from "react";
import { Bell, Mail, Eye } from "lucide-react";

const StatCard: React.FC<{
  color: string;
  value: number;
  label: string;
  icon: React.ReactNode;
}> = ({ color, value, label, icon }) => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex items-center gap-3">
    <div
      className={`h-9 w-9 rounded-md grid place-items-center text-white`}
      style={{ backgroundColor: color }}
    >
      {icon}
    </div>
    <div>
      <div className="text-xl font-semibold text-gray-900">{value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  </div>
);

const UnverifiedUsers: React.FC = () => {
  return (
    <div className="space-y-4">
      {/* Header & tools */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-4 sm:px-5 py-4 flex items-center justify-between">
          <div>
            <div className="font-semibold text-gray-900">Unverified Users</div>
            <div className="text-xs text-gray-500">
              Users who haven't submitted required documents
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              placeholder="Search users..."
              className="h-9 w-56 px-3 rounded-md border border-gray-300 text-sm bg-white"
            />
            <button className="text-indigo-600 inline-flex items-center gap-2 h-9 px-3 rounded-md border border-indigo-600 text-sm">
              Filter
            </button>
            <button className="inline-flex items-center gap-2 h-9 px-3 rounded-md bg-indigo-600 text-white text-sm">
              Send Reminder
            </button>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          color="#ef4444"
          value={247}
          label="Total Unverified"
          icon={<Bell className="h-4 w-4" />}
        />
        <StatCard
          color="#f59e0b"
          value={189}
          label="No Documents"
          icon={<Eye className="h-4 w-4" />}
        />
        <StatCard
          color="#eab308"
          value={58}
          label="Partial Docs"
          icon={<Eye className="h-4 w-4" />}
        />
        <StatCard
          color="#8b5cf6"
          value={34}
          label="Overdue"
          icon={<Mail className="h-4 w-4" />}
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-4 py-2 text-left">
                <input type="checkbox" />
              </th>
              <th className="px-4 py-2 text-left">User</th>
              <th className="px-4 py-2 text-left">Registration Date</th>
              <th className="px-4 py-2 text-left">Status</th>
              <th className="px-4 py-2 text-left">Missing Documents</th>
              <th className="px-4 py-2 text-left">Last Reminder</th>
              <th className="px-4 py-2 text-left">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {[
              {
                name: "Sarah Johnson",
                email: "sarah.johnson@email.com",
                date: "Jan 15, 2024",
                status: "No Documents",
                missing: ["ID"],
                last: "3 days ago",
              },
              {
                name: "Michael Chen",
                email: "m.chen@email.com",
                date: "Jan 12, 2024",
                status: "Partial",
                missing: ["Address"],
                last: "1 day ago",
              },
            ].map((u, i) => (
              <tr key={i} className="text-gray-800">
                <td className="px-4 py-2">
                  <input type="checkbox" />
                </td>
                <td className="px-4 py-2">
                  <div className="font-medium">{u.name}</div>
                  <div className="text-xs text-gray-500">{u.email}</div>
                </td>
                <td className="px-4 py-2">{u.date}</td>
                <td className="px-4 py-2">
                  <span
                    className={
                      u.status === "No Documents"
                        ? "text-[11px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-700"
                        : "text-[11px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700"
                    }
                  >
                    {u.status}
                  </span>
                </td>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    {u.missing.map((m) => (
                      <span
                        key={m}
                        className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-700"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-2">{u.last}</td>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-3 text-indigo-600">
                    <button title="Email Reminder">
                      <Mail className="h-4 w-4" />
                    </button>
                    <button title="View">
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UnverifiedUsers;
