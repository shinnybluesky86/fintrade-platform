import type React from "react";
import { useEffect, useMemo, useState } from "react";
import {
  MoreHorizontal,
  Pencil,
  Trash2,
  Plus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import axios from "axios";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.css";
import { useAdminHeader } from "@/components/admin/herocontext";

// Get Admin API base URL - dynamically detect dev vs production
const getAdminApiUrl = () => {
  // Check for environment variable first
  if (import.meta.env.VITE_ADMIN_API_BASE) {
    return import.meta.env.VITE_ADMIN_API_BASE;
  }
  
  // Dynamically detect based on current hostname
  const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  
  if (isDevelopment) {
    return "http://localhost:5002";
  }
  
  // Production - use the admin subdomain on the same domain
  const protocol = window.location.protocol;
  let hostname = window.location.hostname;
  // Remove www. prefix if present
  if (hostname.startsWith('www.')) {
    hostname = hostname.substring(4);
  }
  return `${protocol}//admin.${hostname}`;
};

const ADMIN_API_BASE = getAdminApiUrl();

type Role = "Super Admin" | "Admin" | "Worker";
type Status = "Active" | "Inactive";

type WorkerRow = {
  _id: string;
  name: string;
  department?: string;
  role: Role;
  status: Status;
  autoLead: boolean;
  voipExt?: string | number;
  email: string;
  lastLogin?: string; // ISO
};

type ApiList = {
  rows: WorkerRow[];
  total: number;
};

const avatarUrl = (seed: string) =>
  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(seed)}&backgroundColor=F3F4F6`;

const RoleChip: React.FC<{ role: Role }> = ({ role }) => {
  const cls =
    role === "Super Admin"
      ? "bg-purple-100 text-purple-700"
      : role === "Admin"
        ? "bg-indigo-100 text-indigo-700"
        : "bg-blue-100 text-blue-700";
  return (
    <span className={`px-2 py-0.5 rounded-full text-[11px] ${cls}`}>
      {role}
    </span>
  );
};

const StatusBadge: React.FC<{ status: Status }> = ({ status }) => {
  const cls =
    status === "Active"
      ? "bg-emerald-50 text-emerald-700"
      : "bg-gray-100 text-gray-600";
  return (
    <span className={`px-2 py-0.5 rounded-full text-[11px] ${cls}`}>
      {status}
    </span>
  );
};

function timeAgo(iso?: string) {
  if (!iso) return "—";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "—";
  const sec = Math.max(1, Math.floor((Date.now() - t) / 1000));
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} minute${min > 1 ? "s" : ""} ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hour${hr > 1 ? "s" : ""} ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} day${day > 1 ? "s" : ""} ago`;
  const d = new Date(t);
  return d.toLocaleDateString();
}

const WorkerManagement: React.FC = () => {
  const { setHero, resetHero } = useAdminHeader();

  const token = useMemo(() => localStorage.getItem("adminToken") || "", []);
  const [rows, setRows] = useState<WorkerRow[]>([]);
  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);
  const pageSize = 5;

  const [roleFilter, setRoleFilter] = useState<"" | Role>("");

  const load = async () => {
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));
      if (roleFilter) params.set("role", roleFilter);

      const res = await axios.get<ApiList>(
        `${ADMIN_API_BASE}/api/admin/workers?${params.toString()}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setRows(res.data.rows || []);
      setTotal(res.data.total || 0);
    } catch (e) {
      // If no backend endpoint yet, fall back to a small demo list so UI is complete.
      const demo: WorkerRow[] = [
        {
          _id: "1",
          name: "Mark Johnson",
          department: "Management",
          role: "Super Admin",
          status: "Active",
          autoLead: true,
          voipExt: 101,
          email: "mark.johnson@company.com",
          lastLogin: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        },
        {
          _id: "2",
          name: "Sarah Wilson",
          department: "Support",
          role: "Worker",
          status: "Active",
          autoLead: false,
          voipExt: 102,
          email: "sarah.wilson@company.com",
          lastLogin: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          _id: "3",
          name: "David Chen",
          department: "Finance",
          role: "Super Admin",
          status: "Active",
          autoLead: true,
          voipExt: 103,
          email: "david.chen@company.com",
          lastLogin: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        },
        {
          _id: "4",
          name: "Emma Davis",
          department: "Sales",
          role: "Worker",
          status: "Inactive",
          autoLead: true,
          voipExt: 104,
          email: "emma.davis@company.com",
          lastLogin: new Date(
            Date.now() - 3 * 24 * 60 * 60 * 1000
          ).toISOString(),
        },
        {
          _id: "5",
          name: "James Brown",
          department: "Marketing",
          role: "Worker",
          status: "Active",
          autoLead: false,
          voipExt: 105,
          email: "james.brown@company.com",
          lastLogin: new Date(
            Date.now() - 7 * 24 * 60 * 60 * 1000
          ).toISOString(),
        },
      ];
      setRows(demo.slice((page - 1) * pageSize, page * pageSize));
      setTotal(demo.length);
    }
  };

  useEffect(() => {
    setHero({
      title: "Workers Management",
      subtitle: "Manage admin-level users and assign permissions.",
    });
    return () => resetHero();
  }, [setHero, resetHero]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, roleFilter]);

  const addWorker = async () => {
    const { value: formValues, isConfirmed } = await Swal.fire({
      title: "Add Worker",
      html:
        '<input id="swal-name" class="swal2-input" placeholder="Full name">' +
        '<input id="swal-email" class="swal2-input" placeholder="Email">' +
        '<select id="swal-role" class="swal2-input"><option>Worker</option><option>Admin</option><option>Super Admin</option></select>',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Create",
      confirmButtonColor: "#4F46E5",
      preConfirm: () => {
        const name = (document.getElementById("swal-name") as HTMLInputElement)
          ?.value;
        const email = (
          document.getElementById("swal-email") as HTMLInputElement
        )?.value;
        const role = (document.getElementById("swal-role") as HTMLSelectElement)
          ?.value as Role;
        if (!name?.trim() || !email?.trim()) {
          Swal.showValidationMessage("Please enter name and email.");
          return;
        }
        return { name: name.trim(), email: email.trim(), role };
      },
    });

    if (!isConfirmed || !formValues) return;

    try {
      const res = await axios.post(
        `${ADMIN_API_BASE}/api/admin/workers`,
        {
          name: formValues.name,
          email: formValues.email,
          role: formValues.role,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const created: WorkerRow = res.data?.worker;
      setRows((prev) => [created, ...prev].slice(0, pageSize));
      setTotal((t) => t + 1);
      Swal.fire({
        icon: "success",
        title: "Worker added",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch (e) {
      // demo fallback
      const demo: WorkerRow = {
        _id: Math.random().toString(36).slice(2),
        name: formValues.name ?? "",
        department: "—",
        role: formValues.role as WorkerRow["role"],
        status: "Active" as WorkerRow["status"],
        autoLead: false,
        voipExt: "",
        email: formValues.email ?? "",
        lastLogin: new Date().toISOString(),
      };

      setRows((prev) => [demo, ...prev].slice(0, pageSize));
      setTotal((t) => t + 1);
      Swal.fire({
        icon: "success",
        title: "Worker added (demo)",
        timer: 1200,
        showConfirmButton: false,
      });
    }
  };

  const editWorker = async (w: WorkerRow) => {
    const { value: formValues, isConfirmed } = await Swal.fire({
      title: "Edit Worker",
      html:
        `<input id="swal-name" class="swal2-input" value="${w.name}" placeholder="Full name">` +
        `<input id="swal-email" class="swal2-input" value="${w.email}" placeholder="Email">` +
        `<select id="swal-role" class="swal2-input">
           <option ${w.role === "Worker" ? "selected" : ""}>Worker</option>
           <option ${w.role === "Admin" ? "selected" : ""}>Admin</option>
           <option ${w.role === "Super Admin" ? "selected" : ""}>Super Admin</option>
         </select>`,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Save",
      confirmButtonColor: "#4F46E5",
      preConfirm: () => {
        const name = (document.getElementById("swal-name") as HTMLInputElement)
          ?.value;
        const email = (
          document.getElementById("swal-email") as HTMLInputElement
        )?.value;
        const role = (document.getElementById("swal-role") as HTMLSelectElement)
          ?.value as Role;
        if (!name?.trim() || !email?.trim()) {
          Swal.showValidationMessage("Please enter name and email.");
          return;
        }
        return { name: name.trim(), email: email.trim(), role };
      },
    });
    if (!isConfirmed || !formValues) return;

    const optimistic = rows.map((r) =>
      r._id === w._id
        ? {
            ...r,
            name: formValues.name,
            email: formValues.email,
            role: formValues.role,
          }
        : r
    );
    const prev = rows;
    setRows(optimistic);

    try {
      await axios.patch(
        `${ADMIN_API_BASE}/api/admin/workers/${w._id}`,
        {
          name: formValues.name,
          email: formValues.email,
          role: formValues.role,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      Swal.fire({
        icon: "success",
        title: "Saved",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch {
      setRows(prev);
      Swal.fire({ icon: "error", title: "Failed to save" });
    }
  };

  const deleteWorker = async (w: WorkerRow) => {
    const { isConfirmed } = await Swal.fire({
      title: `Delete ${w.name}?`,
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#EF4444",
      reverseButtons: true,
      focusCancel: true,
    });
    if (!isConfirmed) return;

    const prev = rows;
    setRows((list) => list.filter((r) => r._id !== w._id));
    setTotal((t) => Math.max(0, t - 1));

    try {
      await axios.delete(`${ADMIN_API_BASE}/api/admin/workers/${w._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      Swal.fire({
        icon: "success",
        title: "Deleted",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch {
      setRows(prev);
      setTotal((t) => t + 1);
      Swal.fire({ icon: "error", title: "Delete failed" });
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const canPrev = page > 1;
  const canNext = page < totalPages;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="px-4 sm:px-5 py-4 flex items-center justify-between">
          <div>
            <div className="font-semibold text-gray-900">All Workers</div>
            <div className="text-xs text-gray-500">
              Manage admin-level users and assign permissions.
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => {
                setPage(1);
                setRoleFilter(e.target.value as any);
              }}
              className="h-9 rounded-md border border-gray-300 px-2 text-sm text-gray-900 bg-white"
            >
              <option value="">Super Admin</option>
              <option value="">All Roles</option>
              <option value="Super Admin">Super Admin</option>
              <option value="Admin">Admin</option>
              <option value="Worker">Worker</option>
            </select>

            <button
              onClick={addWorker}
              className="inline-flex items-center gap-2 bg-indigo-600 text-white text-sm px-3 py-2 rounded-md shadow hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Worker
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5 pb-4">
          <div className="overflow-x-auto">
            <table className="min-w-[900px] w-full text-sm">
              <thead>
                <tr className="border-y border-gray-200 bg-gray-50 text-gray-600">
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-left">User</th>
                  <th className="px-3 py-2 text-left">Role</th>
                  <th className="px-3 py-2 text-left">Auto/Lead</th>
                  <th className="px-3 py-2 text-left">VoIP Ext</th>
                  <th className="px-3 py-2 text-left">Contact</th>
                  <th className="px-3 py-2 text-left">Last Login</th>
                  <th className="px-3 py-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((w) => (
                  <tr key={w._id} className="border-b border-gray-100">
                    <td className="px-3 py-3">
                      <StatusBadge status={w.status} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={avatarUrl(w.name)}
                          alt={w.name}
                          className="h-9 w-9 rounded-full"
                        />
                        <div>
                          <div className="font-medium text-gray-900">
                            {w.name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {w.department || "—"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <RoleChip role={w.role} />
                    </td>
                    <td className="px-3 py-3">
                      {w.autoLead ? (
                        <span className="text-emerald-700">Enabled</span>
                      ) : (
                        <span className="text-gray-500">Disabled</span>
                      )}
                    </td>
                    <td className="px-3 py-3">{w.voipExt || "—"}</td>
                    <td className="px-3 py-3 text-gray-700">{w.email}</td>
                    <td className="px-3 py-3 text-gray-700">
                      {timeAgo(w.lastLogin)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2 text-gray-600">
                        <button
                          className="p-1 hover:text-indigo-600"
                          title="Edit"
                          onClick={() => editWorker(w)}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          className="p-1 hover:text-rose-600"
                          title="Delete"
                          onClick={() => deleteWorker(w)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        <button
                          className="p-1 hover:text-gray-900"
                          title="More"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-3 py-6 text-gray-500">
                      No workers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Footer / pagination */}
          <div className="mt-3 flex items-center justify-between">
            <div className="text-xs text-gray-600">
              Showing {rows.length ? (page - 1) * pageSize + 1 : 0} to{" "}
              {(page - 1) * pageSize + rows.length} of {total} entries
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                onClick={() => canPrev && setPage((p) => p - 1)}
                disabled={!canPrev}
                className="h-8 w-8 grid place-items-center rounded-md border border-gray-300 text-gray-700 disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPages }).map((_, i) => {
                const p = i + 1;
                const active = p === page;
                return (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`h-8 w-8 grid place-items-center rounded-md border ${
                      active
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "border-gray-300 text-gray-700 bg-white"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
              <button
                onClick={() => canNext && setPage((p) => p + 1)}
                disabled={!canNext}
                className="h-8 w-8 grid place-items-center rounded-md border border-gray-300 text-gray-700 disabled:opacity-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkerManagement;
