// src/pages/admin/ActiveUsers.tsx
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  Edit2,
  Trash2,
  ChevronDown,
  RefreshCw,
  MoreHorizontal,
  CheckCircle2,
  Calendar,
  Users,
  DollarSign,
  UserCheck,
} from "lucide-react";
import axios from "axios";
import { DateRange } from "react-date-range";
import { useAdminHeader } from "@/components/admin/herocontext";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.css";

const ADMIN_API_BASE = "https://admin.daimondrock-ai.com";

type Row = {
  _id: string;
  userId: string;
  accountId: string;
  online: boolean;
  type: "Live" | "Demo";
  ftd: "FTD" | "-";
  firstName: string;
  lastName: string;
  phone?: string;
  email: string;
  country?: string;
  salesStatus: string;
  signupDate: string;
  agent: string;
  commentDate?: string;
  ftdDate?: string;
  depositId?: string;
  history?: number;
  ip?: string;
};

const chip = (text: string, tone: "green" | "gray" | "blue" | "amber") => {
  const map = {
    green: "bg-emerald-100 text-emerald-700",
    gray: "bg-gray-100 text-gray-700",
    blue: "bg-blue-100 text-blue-700",
    amber: "bg-amber-100 text-amber-700",
  } as const;
  return (
    <span className={`px-2 py-0.5 rounded-full text-[11px] ${map[tone]}`}>
      {text}
    </span>
  );
};

const OnlineDot: React.FC<{ on?: boolean }> = ({ on }) => (
  <div className="flex items-center justify-center">
    <span
      className={`inline-block h-2.5 w-2.5 rounded-full ${
        on ? "bg-emerald-500" : "bg-emerald-300"
      }`}
    />
  </div>
);

// ---- Mini stat cards ----
type StatCardProps = {
  title: string;
  value: string | number;
  icon: React.ElementType;
  iconColor: string;
};

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon: Icon,
  iconColor,
}) => (
  <div className="bg-white rounded-lg shadow p-4 flex items-center gap-3">
    <div
      className={`h-10 w-10 flex items-center justify-center rounded-md ${iconColor} bg-opacity-10`}
    >
      <Icon className={`w-5 h-5 ${iconColor}`} />
    </div>
    <div>
      <div className="text-lg font-bold text-gray-900">{value}</div>
      <div className="text-sm text-gray-500">{title}</div>
    </div>
  </div>
);

// ---- Constant options for dropdowns ----
const AGENT_OPTIONS = ["No Agent", "Super Admin", "Admin", "Worker"] as const;

const SALES_STATUS_OPTIONS = [
  "Select One",
  "NEW",
  "CALLBACK",
  "NA",
  "UNDER_AGE",
  "DENY_REGISTRATION",
  "DEPOSIT",
  "NOT_INTERESTED",
  "VOICE_MAIL",
  "adel",
  "Lose",
] as const;

const ActiveUsers: React.FC = () => {
  const navigate = useNavigate();
  const { setHero, resetHero } = useAdminHeader();

  // filters
  const [searchBy, setSearchBy] = useState("id");
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("");
  const [status, setStatus] = useState("");
  const [agent, setAgent] = useState("");

  // date range (default = today) — but NOT applied until user explicitly picks
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const [dateRange, setDateRange] = useState([
    { startDate: today, endDate: endOfToday, key: "selection" as const },
  ]);
  const [useDateFilter, setUseDateFilter] = useState(false); // ← NEW: off initially
  const [showCalendar, setShowCalendar] = useState(false);
  const calendarRef = useRef<HTMLDivElement | null>(null);

  // data
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 50;

  // KPI data
  const [totalUsers, setTotalUsers] = useState(0); // all-time live users (from backend)
  const [totalDeposits, setTotalDeposits] = useState(0);
  const [ftdCount, setFtdCount] = useState(0);

  // selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const bulkRef = useRef<HTMLDivElement | null>(null);
  const [bulkAgent, setBulkAgent] = useState<string>("No Agent");
  const [bulkStatus, setBulkStatus] = useState<string>("Select One");

  const token = localStorage.getItem("adminToken") || "";

  // role state (decoded from JWT)
  const getRoleFromToken = (): "superadmin" | "admin" | "worker" | null => {
    try {
      if (!token) return null;
      const [, payload] = token.split(".");
      if (!payload) return null;
      const json = JSON.parse(atob(payload));
      const r = (json?.role || "").toString().toLowerCase();
      if (r === "superadmin" || r === "admin" || r === "worker") return r;
      return null;
    } catch {
      return null;
    }
  };
  const [role, setRole] = useState<"superadmin" | "admin" | "worker" | null>(
    null
  );

  useEffect(() => {
    const r = getRoleFromToken();
    setRole(r);
    // lock agent to "Worker" when a worker logs in
    if (r === "worker") {
      setAgent("Worker");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Visible columns (default: all) — will be overridden by permissions for this role
  const columns = [
    "ID",
    "Online",

    "First Name",
    "Last Name",
    "Phone",
    "Email",
    "Country",
    "Sales Status",
    "Signup Date",
    "Agent",

    "Action",
  ] as const;
  type Col = (typeof columns)[number];

  const [visibleCols, setVisibleCols] = useState<Set<Col>>(
    () => new Set(columns)
  );

  // Fetch and apply column permissions for this role
  useEffect(() => {
    const r = getRoleFromToken();
    if (!r) return;

    (async () => {
      try {
        const res = await axios.get(
          `${ADMIN_API_BASE}/api/admin/column-permissions`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const roles = (res.data?.roles || []) as Array<{
          role: "superadmin" | "admin" | "worker";
          columns: string[];
        }>;
        const mine = roles.find((rr) => rr.role === r);
        if (!mine) return;

        const allowed = new Set(mine.columns as Col[]);
        const next = new Set<Col>();
        columns.forEach((c) => {
          if (allowed.has(c)) next.add(c);
        });
        setVisibleCols(next.size > 0 ? next : new Set(columns));
      } catch (e) {
        console.error("Failed to load column permissions", e);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = async () => {
    try {
      const params = new URLSearchParams();
      if (query) params.set("search", query);
      if (searchBy) params.set("searchBy", searchBy);
      if (country) params.set("country", country);
      if (status) params.set("status", status);

      // Force agent=Worker for workers even if dropdown attempts to change
      if (role === "worker") {
        params.set("agent", "Worker");
      } else if (agent) {
        params.set("agent", agent);
      }

      // ⬇️ Apply dates ONLY if user explicitly chose a range
      if (useDateFilter) {
        if (dateRange[0].startDate)
          params.set("signupDateFrom", dateRange[0].startDate.toISOString());
        if (dateRange[0].endDate)
          params.set("signupDateTo", dateRange[0].endDate.toISOString());
      }

      params.set("page", String(page));
      params.set("pageSize", String(pageSize));

      const res = await axios.get(
        `${ADMIN_API_BASE}/api/admin/active-users?${params.toString()}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setRows(res.data.rows || []);
      setTotal(res.data.total || 0);
      setTotalUsers(res.data.totalLiveUsersAllTime || 0);
      setTotalDeposits(res.data.totalDeposits || 0);
      setFtdCount(res.data.ftdCount || 0);
      setSelectedIds(new Set());
    } catch (err) {
      console.error("Failed to load active users:", err);
    }
  };

  // ✅ Only load AFTER role has been resolved to avoid the initial unfiltered fetch
  useEffect(() => {
    if (role === null) return; // <-- guard: wait until we know the role
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    page,
    searchBy,
    query,
    country,
    status,
    agent,
    dateRange,
    useDateFilter,
    role,
  ]);

  // click outside handlers for calendar & bulk dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        showCalendar &&
        calendarRef.current &&
        !calendarRef.current.contains(e.target as Node)
      ) {
        setShowCalendar(false);
      }
      if (
        bulkOpen &&
        bulkRef.current &&
        !bulkRef.current.contains(e.target as Node)
      ) {
        setBulkOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showCalendar, bulkOpen]);

  // Hero setup
  useEffect(() => {
    const HeroCards = (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Active Users"
          value={totalUsers}
          icon={Users}
          iconColor="text-indigo-600"
        />
        <StatCard
          title="Repeat Traders"
          value={rows.filter((r) => r.history && r.history > 1).length}
          icon={CheckCircle2}
          iconColor="text-emerald-600"
        />
        <StatCard
          title="Total Deposits"
          value={totalDeposits}
          icon={DollarSign}
          iconColor="text-orange-600"
        />
        <StatCard
          title="FTD"
          value={ftdCount}
          icon={UserCheck}
          iconColor="text-purple-600"
        />
      </div>
    );

    setHero({
      title: "Dashboard Users",
      subtitle: "Track user activity, signups and engagement.",
      under: HeroCards,
    });

    return () => resetHero();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, totalUsers, totalDeposits, ftdCount]);

  const filtered = useMemo(() => rows, [rows]);
  const col = (name: Col) => visibleCols.has(name);

  // selection helpers
  const toggleRow = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const toggleAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(filtered.map((r) => r._id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  // ---- BULK SUBMIT (persist to DB) ----
  const applyBulk = async () => {
    if (selectedIds.size === 0) return;

    const selectedUserIds = rows
      .filter((r) => selectedIds.has(r._id))
      .map((r) => r.userId)
      .filter(Boolean);

    try {
      const payload: any = { userIds: selectedUserIds };
      if (bulkAgent) payload.agent = bulkAgent;
      if (bulkStatus && bulkStatus !== "Select One")
        payload.salesStatus = bulkStatus;

      await axios.patch(
        `${ADMIN_API_BASE}/api/admin/active-users/bulk`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setRows((prev) =>
        prev.map((r) => {
          if (!selectedIds.has(r._id)) return r;
          const updates: Partial<Row> = {};
          if (payload.agent) updates.agent = payload.agent;
          if (payload.salesStatus) updates.salesStatus = payload.salesStatus;
          return { ...r, ...updates };
        })
      );
    } catch (e) {
      console.error("Bulk update failed", e);
    } finally {
      setBulkOpen(false);
    }
  };

  // ---- Export selected (CSV without Mongo _id) ----
  const exportSelected = () => {
    const selected = rows.filter((r) => selectedIds.has(r._id));
    if (selected.length === 0) return;

    const header = [
      "AccountId",
      "Online",
      "FirstName",
      "LastName",
      "Phone",
      "Email",
      "Country",
      "SalesStatus",
      "SignupDate",
      "Agent",
    ];
    const csv = [
      header.join(","),
      ...selected.map((r) =>
        [
          r.accountId,
          r.online ? "1" : "0",

          r.firstName,
          r.lastName,
          r.phone ?? "",
          r.email,
          r.country ?? "",
          r.salesStatus ?? "",
          r.signupDate,
          r.agent ?? "",
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `active-users-selected-${selected.length}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // ---- BULK DELETE with SweetAlert2 confirmation ----
  const deleteSelected = async () => {
    if (selectedIds.size === 0) return;

    const { isConfirmed } = await Swal.fire({
      title: `Delete selected users?`,
      text: "This will permanently remove the selected accounts.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#2563eb",
      reverseButtons: true,
      focusCancel: true,
    });

    if (!isConfirmed) return;

    Swal.fire({
      title: "Deleting...",
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      const accountIds = Array.from(selectedIds);

      const res = await axios.post(
        `${ADMIN_API_BASE}/api/admin/active-users/bulk-delete`,
        { accountIds },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setRows((prev) => prev.filter((r) => !selectedIds.has(r._id)));
      setSelectedIds(new Set());

      Swal.close();
      await Swal.fire({
        icon: "success",
        title: "Deleted",
        text: `Deleted ${res.data?.deleted ?? accountIds.length} item(s).`,
      });
    } catch (e: any) {
      Swal.close();
      await Swal.fire({
        icon: "error",
        title: "Delete failed",
        text:
          e?.response?.data?.message || "Something went wrong while deleting.",
      });
    }
  };
  // Single-row delete using the existing bulk-delete endpoint
  const deleteOne = async (accountId: string) => {
    const { isConfirmed } = await Swal.fire({
      title: `Delete this user?`,
      text: "This will permanently remove this account.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#2563eb",
      reverseButtons: true,
      focusCancel: true,
    });

    if (!isConfirmed) return;

    // non-blocking loader
    Swal.fire({
      title: "Deleting...",
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      await axios.post(
        `${ADMIN_API_BASE}/api/admin/active-users/bulk-delete`,
        { accountIds: [accountId] },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setRows((prev) => prev.filter((r) => r._id !== accountId));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(accountId);
        return next;
      });

      Swal.close();
      await Swal.fire({
        icon: "success",
        title: "Deleted",
        text: "Account deleted.",
      });
    } catch (e: any) {
      Swal.close();
      await Swal.fire({
        icon: "error",
        title: "Delete failed",
        text:
          e?.response?.data?.message || "Something went wrong while deleting.",
      });
    }
  };

  // ---- Single-cell updates (persist to DB) ----
  const updateUserField = async (userId: string, update: Partial<Row>) => {
    try {
      await axios.patch(
        `${ADMIN_API_BASE}/api/admin/active-users/${userId}`,
        update,
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (e) {
      console.error("Row update failed", e);
    }
  };

  return (
    <div className=" min-h-screen overflow-y-auto mx-auto px-3 sm:px-4 py-0 relative">
      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-lg p-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Date Range Picker */}
          <div className="relative">
            <button
              onClick={() => setShowCalendar(!showCalendar)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-gray-300 text-gray-700 bg-white font-medium text-sm"
            >
              <Calendar className="h-4 w-4 text-blue-600" />
              {(() => {
                const start = dateRange[0].startDate;
                const end = dateRange[0].endDate;
                const formatUTC = (d: Date) => {
                  const year = d.getUTCFullYear();
                  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
                  const day = String(d.getUTCDate()).padStart(2, "0");
                  return `${day}/${month}/${year}`;
                };
                return `${formatUTC(start)} - ${formatUTC(end)}`;
              })()}
              <ChevronDown className="h-4 w-4 opacity-80" />
            </button>

            {showCalendar && (
              <div
                ref={calendarRef}
                className="absolute z-20 mt-2 bg-white rounded-lg shadow-lg border border-gray-200"
              >
                <DateRange
                  editableDateInputs={true}
                  onChange={(item) => {
                    if (item.selection.startDate && item.selection.endDate) {
                      setDateRange([{
                        startDate: item.selection.startDate,
                        endDate: item.selection.endDate,
                        key: "selection"
                      }]);
                    }
                    setUseDateFilter(true); // ← user explicitly picked a range
                  }}
                  moveRangeOnFirstSelection={false}
                  ranges={dateRange}
                />
              </div>
            )}
          </div>

          {/* Filters */}
          <select
            value={searchBy}
            onChange={(e) => setSearchBy(e.target.value)}
            className="h-9 rounded-md border border-gray-300 px-2 text-sm text-gray-900 bg-white"
          >
            <option value="id">ID</option>
            <option value="email">Email</option>
            <option value="phone">Phone</option>
            <option value="name">Name</option>
          </select>

          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter search item"
            className="h-9 rounded-md border border-gray-300 px-2 text-sm text-gray-900 bg-white placeholder:text-gray-500"
          />

          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="h-9 rounded-md border border-gray-300 px-2 text-sm text-gray-900 bg-white"
          >
            <option value="">Country</option>
            {["GB", "FR", "CN", "AE", "JP"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-md border border-gray-300 px-2 text-sm text-gray-900 bg-white"
          >
            <option value="">Status</option>
            <option>NEW</option>
            <option>CALL_BACK</option>
            <option>PENDING</option>
            <option>NOT_INTERESTED</option>
          </select>

          <select
            value={role === "worker" ? "Worker" : agent}
            onChange={(e) => {
              if (role === "worker") return; // lock for workers
              setAgent(e.target.value);
            }}
            disabled={role === "worker"}
            className="h-9 rounded-md border border-gray-300 px-2 text-sm text-gray-900 bg-white"
          >
            <option value="">Agent</option>
            <option>No Agent</option>
            {AGENT_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>

          {/* Reset button */}
          <button
            onClick={() => {
              setSearchBy("id");
              setQuery("");
              setCountry("");
              setStatus("");
              setAgent(role === "worker" ? "Worker" : "");
              setPage(1);
              setUseDateFilter(false); // ← disable date filter on reset
              load();
            }}
            className="ml-auto inline-flex items-center gap-2 h-9 px-3 rounded-md bg-gray-100 text-gray-800 text-sm"
          >
            <RefreshCw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>

      {/* Bulk toolbar */}
      <div className="mt-3 flex items-center gap-2">
        <div className="relative" ref={bulkRef}>
          <button
            onClick={() => setBulkOpen((v) => !v)}
            className="inline-flex items-center gap-2 h-9 px-3 rounded-md bg-blue-600 text-white text-sm"
          >
            Selected Leads: {selectedIds.size}
            <ChevronDown className="h-4 w-4 opacity-90" />
          </button>

          {bulkOpen && (
            <div className="absolute z-20 mt-2 w-72 rounded-md border border-gray-200 bg-white shadow-lg p-3">
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-semibold text-gray-600 mb-1">
                    Agent
                  </div>
                  <select
                    className="w-full h-9 rounded-md border border-gray-300 px-2 text-sm text-black"
                    value={bulkAgent}
                    onChange={(e) => setBulkAgent(e.target.value)}
                  >
                    {AGENT_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="text-xs font-semibold text-gray-600 mb-1">
                    Status
                  </div>
                  <select
                    className="w-full h-9 rounded-md border border-gray-300 px-2 text-sm text-black"
                    value={bulkStatus}
                    onChange={(e) => setBulkStatus(e.target.value)}
                  >
                    {SALES_STATUS_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={applyBulk}
                  className="w-full h-9 rounded-md bg-blue-600 text-white text-sm font-medium"
                >
                  Submit
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={exportSelected}
          className="inline-flex items-center gap-2 h-9 px-3 rounded-md bg-emerald-600 text-white text-sm"
        >
          Export: {selectedIds.size}
        </button>
        <button
          onClick={deleteSelected}
          className="inline-flex items-center gap-2 h-9 px-3 rounded-md bg-rose-600 text-white text-sm"
        >
          Delete: {selectedIds.size}
        </button>
      </div>

      {/* Table */}
      <div className="mt-3 overflow-x-auto border border-gray-200 rounded-lg bg-white">
        <table className="min-w-[1200px] w-full text-sm border-l border-gray-200">
          <thead>
            <tr>
              <th className="px-3 py-2 text-left whitespace-nowrap border-b border-gray-200">
                <input
                  type="checkbox"
                  className="h-4 w-4"
                  onChange={(e) => toggleAll(e.currentTarget.checked)}
                  checked={
                    filtered.length > 0 && selectedIds.size === filtered.length
                  }
                  aria-label="Select all rows"
                />
              </th>
              {columns.map(
                (c) =>
                  col(c) && (
                    <th
                      key={c}
                      className="px-3 py-2 text-center whitespace-nowrap text-blue-600 border-b border-gray-200"
                    >
                      {c}
                    </th>
                  )
              )}
            </tr>
          </thead>
          <tbody className="text-gray-800">
            {filtered.map((r) => (
              <tr key={r._id} className="odd:bg-white even:bg-gray-50">
                <td className="px-3 py-2 border-l border-gray-200">
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={selectedIds.has(r._id)}
                    onChange={() => toggleRow(r._id)}
                    aria-label={`Select row for account ${r.accountId}`}
                  />
                </td>

                {col("ID") && (
                  <td className="px-3 py-2 border-l border-gray-200">
                    <button
                      onClick={() => navigate(`/admin/accounts/${r._id}`)}
                      className="text-blue-600 hover:underline"
                    >
                      {r.accountId}
                    </button>
                  </td>
                )}
                {col("Online") && (
                  <td className="px-3 py-2 border-l border-gray-200 text-center">
                    <OnlineDot on={r.online} />
                  </td>
                )}

                {col("First Name") && (
                  <td className="px-3 py-2 border-l border-gray-200 text-center">
                    {r.firstName}
                  </td>
                )}
                {col("Last Name") && (
                  <td className="px-3 py-2 border-l border-gray-200 text-center">
                    {r.lastName}
                  </td>
                )}
                {col("Phone") && (
                  <td className="px-3 py-2 border-l border-gray-200 text-center">
                    {r.phone || "-"}
                  </td>
                )}
                {col("Email") && (
                  <td className="px-3 py-2 border-l border-gray-200 text-center">
                    {r.email}
                  </td>
                )}
                {col("Country") && (
                  <td className="px-3 py-2 border-l border-gray-200 text-center">
                    {r.country || "-"}
                  </td>
                )}

                {col("Sales Status") && (
                  <td className="px-3 py-2 border-l border-gray-200 text-center">
                    <select
                      className="h-8 rounded-md border border-gray-300 px-2 text-xs bg-white"
                      value={r.salesStatus || "Select One"}
                      onChange={async (e) => {
                        const v = e.target.value;
                        setRows((prev) =>
                          prev.map((row) =>
                            row._id === r._id ? { ...row, salesStatus: v } : row
                          )
                        );
                        await updateUserField(r.userId, { salesStatus: v });
                      }}
                    >
                      {SALES_STATUS_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </td>
                )}

                {col("Signup Date") && (
                  <td className="px-3 py-2 border-l border-gray-200 text-center">
                    {(() => {
                      const d = new Date(r.signupDate);
                      const year = d.getUTCFullYear();
                      const month = String(d.getUTCMonth() + 1).padStart(2, "0");
                      const day = String(d.getUTCDate()).padStart(2, "0");
                      return `${day}/${month}/${year}`;
                    })()}
                  </td>
                )}

                {col("Agent") && (
                  <td className="px-3 py-2 border-l border-gray-200 text-center">
                    <select
                      className="h-8 rounded-md border border-gray-300 px-2 text-xs bg-white"
                      value={r.agent || "No Agent"}
                      onChange={async (e) => {
                        const v = e.target.value;
                        setRows((prev) =>
                          prev.map((row) =>
                            row._id === r._id ? { ...row, agent: v } : row
                          )
                        );
                        await updateUserField(r.userId, { agent: v });
                      }}
                    >
                      {AGENT_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </td>
                )}

                {col("Action") && (
                  <td className="px-3 py-2 border-l border-gray-200">
                    <div className="flex items-center gap-2 text-gray-600">
                      <button
                        className="p-1 hover:text-blue-600"
                        title="View"
                        onClick={() => navigate(`/admin/accounts/${r._id}`)}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button className="p-1 hover:text-amber-600" title="Edit">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        className="p-1 hover:text-rose-600"
                        title="Delete"
                        onClick={() => deleteOne(r._id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>

                      <button className="p-1 hover:text-gray-800" title="More">
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="mt-3 text-xs text-gray-700">
        {rows.length > 0 ? (page - 1) * pageSize + 1 : 0} –{" "}
        {(page - 1) * pageSize + rows.length} of {total}
      </div>
    </div>
  );
};

export default ActiveUsers;
