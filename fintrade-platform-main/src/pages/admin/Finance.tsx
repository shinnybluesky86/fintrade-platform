// src/pages/admin/Finance.tsx
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import {
  Download,
  DollarSign,
  CheckCircle2,
  XCircle,
  Clock4,
  CreditCard,
  Search,
  Eye,
} from "lucide-react";
import { useAdminHeader } from "@/components/admin/herocontext";
import axios from "axios";
import Swal from "sweetalert2";

// Get Admin API base URL - dynamically detect dev vs production
const getAdminApiUrl = () => {
  const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  
  if (isDevelopment) {
    return "http://localhost:5002";
  }
  
  // Production - strip www. and use admin subdomain
  const protocol = window.location.protocol;
  let hostname = window.location.hostname;
  // Remove www. prefix if present
  if (hostname.startsWith('www.')) {
    hostname = hostname.substring(4);
  }
  return `${protocol}//admin.${hostname}`;
};

const ADMIN_API_BASE = getAdminApiUrl();

type TxStatus = "Pending" | "Approved" | "Rejected";
type TxKind = "deposit" | "withdrawal";

type Tx = {
  _id: string;
  userId: string;
  accountId: string;
  accountDisplayId: string;
  kind: TxKind;
  method: string;
  amount: number;
  currency: "USD" | "EUR";
  status: TxStatus;
  createdAt: string;
};

const money = (n: number) =>
  n.toLocaleString(undefined, { style: "currency", currency: "USD" });

const StatusPill: React.FC<{ status: TxStatus }> = ({ status }) => {
  const styles =
    status === "Approved"
      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
      : status === "Pending"
        ? "bg-amber-100 text-amber-700 border-amber-200"
        : "bg-rose-100 text-rose-700 border-rose-200";
  return (
    <span className={`px-2 py-0.5 text-xs rounded-full border ${styles}`}>
      {status}
    </span>
  );
};

const MiniKPI: React.FC<{
  icon: React.ReactNode;
  value: string;
  label: string;
}> = ({ icon, value, label }) => (
  <div className="bg-white rounded-md shadow-sm p-4">
    <div className="flex items-center gap-3">
      <div className="h-9 w-9 rounded-md bg-indigo-50 text-indigo-600 flex items-center justify-center">
        {icon}
      </div>
      <div>
        <div className="text-lg font-semibold text-gray-900">{value}</div>
        <div className="text-[12px] text-gray-500">{label}</div>
      </div>
    </div>
  </div>
);

const pill =
  "px-4 py-1.5 rounded-md text-sm font-medium transition border border-white/10";
const active = "bg-white text-gray-900 shadow";
const inactive =
  "text-white/90 hover:bg-white/10 hover:text-white backdrop-blur";

const TabsRow: React.FC<{
  tab: "Deposits" | "Withdrawals";
  setTab: (t: "Deposits" | "Withdrawals") => void;
}> = ({ tab, setTab }) => {
  return (
    <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md p-1.5 rounded-lg">
      <button
        className={[pill, tab === "Deposits" ? active : inactive].join(" ")}
        onClick={() => setTab("Deposits")}
      >
        Deposits
      </button>
      <button
        className={[pill, tab === "Withdrawals" ? active : inactive].join(" ")}
        onClick={() => setTab("Withdrawals")}
      >
        Withdrawals
      </button>
    </div>
  );
};

const Finance: React.FC = () => {
  const { setHero, resetHero } = useAdminHeader();
  const [tab, setTab] = useState<"Deposits" | "Withdrawals">("Deposits");
  const [statusFilter, setStatusFilter] = useState<"All" | TxStatus>("All");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchRows = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("adminToken")!;
      const params: any = {
        kind: tab === "Deposits" ? "deposit" : "withdrawal",
      };
      if (statusFilter !== "All") params.status = statusFilter;
      if (q) params.q = q;

      const res = await axios.get(
        `${ADMIN_API_BASE}/api/finance/transactions`,
        {
          params,
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setRows(res.data.transactions || []);
    } catch (err) {
      console.error("Finance fetch error", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRows();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, statusFilter]);

  const filtered = useMemo(() => {
    if (!q) return rows;
    const s = q.toLowerCase();
    return rows.filter(
      (r) =>
        r.accountDisplayId.toLowerCase().includes(s) ||
        r.method.toLowerCase().includes(s)
    );
  }, [rows, q]);

  // KPI header (computed from `rows`, which are already scoped by tab/filter)
  useEffect(() => {
    const pendingCount = rows.filter((r) => r.status === "Pending").length;
    const approvedCount = rows.filter((r) => r.status === "Approved").length;
    const rejectedCount = rows.filter((r) => r.status === "Rejected").length;

    const totalAsked = rows.reduce((s, r) => s + r.amount, 0);
    const labelAsked =
      tab === "Withdrawals" ? "Total Withdrawal Asked" : "Total Deposit Asked";

    const Under = (
      <div className="space-y-3">
        <TabsRow tab={tab} setTab={setTab} />

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <MiniKPI
            icon={<Clock4 className="w-5 h-5" />}
            value={`${pendingCount}`}
            label="Pending"
          />
          <MiniKPI
            icon={<CheckCircle2 className="w-5 h-5" />}
            value={`${approvedCount}`}
            label="Approved"
          />
          <MiniKPI
            icon={<XCircle className="w-5 h-5" />}
            value={`${rejectedCount}`}
            label="Rejected"
          />
          <MiniKPI
            icon={<DollarSign className="w-5 h-5" />}
            value={money(totalAsked)}
            label={labelAsked}
          />
          <MiniKPI
            icon={<CreditCard className="w-5 h-5" />}
            value={money(rows.reduce((s, r) => s + r.amount, 0))}
            label="Total Volume"
          />
        </div>
      </div>
    );

    setHero({
      title: "Finance Management",
      subtitle:
        "Track deposits, withdrawals, payment gateways and transaction logs.",
      actions: (
        <button className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium px-3 py-2 rounded-md">
          <Download className="w-4 h-4" />
          Export Report
        </button>
      ),
      under: Under,
    });

    return () => resetHero();
  }, [setHero, resetHero, tab, rows]);

  // --- Optimistic update helpers ---
  const applyStatusLocally = (id: string, nextStatus: TxStatus) => {
    setRows((prev) => {
      const updated = prev.map((r) =>
        r._id === id ? { ...r, status: nextStatus } : r
      );
      if (statusFilter !== "All") {
        return updated.filter((r) => r.status === statusFilter);
      }
      return updated;
    });
  };

  const revertStatusLocally = (id: string, prevStatus: TxStatus) => {
    setRows((prev) => {
      const exists = prev.some((r) => r._id === id);
      const restored = exists
        ? prev.map((r) => (r._id === id ? { ...r, status: prevStatus } : r))
        : prev;
      if (statusFilter !== "All") {
        return restored.filter((r) => r.status === statusFilter);
      }
      return restored;
    });
  };

  const approve = async (id: string) => {
    const prevRow = rows.find((r) => r._id === id);
    const prevStatus: TxStatus | undefined = prevRow?.status;
    applyStatusLocally(id, "Approved");

    try {
      const token = localStorage.getItem("adminToken")!;
      await axios.patch(
        `${ADMIN_API_BASE}/api/finance/transactions/${id}/approve`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err: any) {
      revertStatusLocally(id, prevStatus || "Pending");
      alert(err?.response?.data?.message || "Approve failed");
    }
  };

  const reject = async (id: string) => {
    // SweetAlert2 prompt for reason (and cancel support)
    const result = await Swal.fire({
      title: "Reject request?",
      text: "Optionally provide a reason.",
      input: "text",
      inputPlaceholder: "Reason (optional)",
      showCancelButton: true,
      confirmButtonText: "Reject",
      confirmButtonColor: "#ef4444", // tailwind rose-500
      cancelButtonText: "Cancel",
      focusConfirm: false,
    });

    if (result.isDismissed) return; // user cancelled
    const note = (result.value as string) ?? "";

    // optimistic update
    const prevRow = rows.find((r) => r._id === id);
    const prevStatus: TxStatus | undefined = prevRow?.status;
    applyStatusLocally(id, "Rejected");

    try {
      const token = localStorage.getItem("adminToken")!;
      await axios.patch(
        `${ADMIN_API_BASE}/api/finance/transactions/${id}/reject`,
        { note },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Optional success toast
      await Swal.fire({
        icon: "success",
        title: "Request rejected",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch (err: any) {
      revertStatusLocally(id, prevStatus || "Pending");
      await Swal.fire({
        icon: "error",
        title: "Reject failed",
        text: err?.response?.data?.message || "Could not reject the request.",
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* toolbar */}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-900">
          {tab === "Deposits" ? "Deposit Requests" : "Withdrawal Requests"}
        </h2>

        <div className="flex items-center gap-2">
          <select
            className="h-9 text-sm text-black rounded-md border border-gray-200 bg-white px-2"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>

          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Search ${tab.toLowerCase()}`}
              className="h-9 w-56 pl-7 pr-2 rounded-md border border-gray-200 text-sm 
               bg-white text-black placeholder-gray-400"
              onKeyDown={(e) => e.key === "Enter" && fetchRows()}
            />
          </div>
        </div>
      </div>

      {/* table */}
      <div className="bg-white rounded-md shadow-sm overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-2 text-left font-medium">Account</th>
              <th className="px-4 py-2 text-left font-medium">Amount</th>
              <th className="px-4 py-2 text-left font-medium">Method</th>
              <th className="px-4 py-2 text-left font-medium">Date</th>
              <th className="px-4 py-2 text-left font-medium">Status</th>
              <th className="px-4 py-2 text-left font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-gray-500">
                  Loading…
                </td>
              </tr>
            )}
            {!loading &&
              filtered.map((r) => (
                <tr key={r._id} className="text-gray-700">
                  <td className="px-4 py-2 font-medium">
                    #{r.accountDisplayId}
                  </td>
                  <td className="px-4 py-2">{money(r.amount)}</td>
                  <td className="px-4 py-2">{r.method}</td>
                  <td className="px-4 py-2">
                    {(() => {
                      const d = new Date(r.createdAt);
                      const year = d.getUTCFullYear();
                      const month = String(d.getUTCMonth() + 1).padStart(2, "0");
                      const day = String(d.getUTCDate()).padStart(2, "0");
                      const hours = String(d.getUTCHours()).padStart(2, "0");
                      const minutes = String(d.getUTCMinutes()).padStart(2, "0");
                      const seconds = String(d.getUTCSeconds()).padStart(2, "0");
                      return `${day}/${month}/${year} ${hours}:${minutes}:${seconds} UTC`;
                    })()}
                  </td>
                  <td className="px-4 py-2">
                    <StatusPill status={r.status} />
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      <button
                        disabled={r.status !== "Pending"}
                        onClick={() => approve(r._id)}
                        className="h-7 px-2 rounded-md text-xs font-medium bg-emerald-100 text-emerald-700 hover:bg-emerald-200 disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        disabled={r.status !== "Pending"}
                        onClick={() => reject(r._id)}
                        className="h-7 px-2 rounded-md text-xs font-medium bg-rose-100 text-rose-700 hover:bg-rose-200 disabled:opacity-50"
                      >
                        Reject
                      </button>
                      <button className="h-7 w-7 rounded-md border border-gray-200 hover:bg-gray-50 grid place-items-center">
                        <Eye className="w-4 h-4 text-gray-500" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            {!loading && filtered.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-gray-500 text-sm"
                >
                  No records match your filters
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Finance;
