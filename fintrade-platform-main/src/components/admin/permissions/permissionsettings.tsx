// src/components/admin/permissions/permissionsettings.tsx
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { Download, Save } from "lucide-react";
import axios from "axios";
import clsx from "clsx";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.css";

type Role = "superadmin" | "admin" | "worker";

type RoleRow = {
  id: string;
  role: Role;
  name: string;
  email: string;
  table: "Users";
  cols: Record<string, boolean>; // column -> visible
};

// EXACT columns (order preserved)
const ALL_COLUMNS = [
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

// Defaults per role (UI fallback only; server is source of truth)
const presetByRole: Record<
  Role,
  Partial<Record<(typeof ALL_COLUMNS)[number], boolean>>
> = {
  superadmin: Object.fromEntries(ALL_COLUMNS.map((c) => [c, true])) as Record<
    string,
    boolean
  >,
  admin: Object.fromEntries(ALL_COLUMNS.map((c) => [c, true])) as Record<
    string,
    boolean
  >,
  worker: {
    ID: true,
    Online: true,
    "First Name": true,
    "Last Name": true,
    Phone: true,
    Email: false,
    Country: true,
    "Sales Status": true,
    "Signup Date": true,
    Agent: true,
    Action: true,
  },
};

const seedRole = (role: Role, name: string, email: string): RoleRow => {
  const cols: Record<string, boolean> = {};
  const defaults = presetByRole[role];
  ALL_COLUMNS.forEach((c) => {
    cols[c] = (defaults as any)[c] ?? true;
  });
  return {
    id: `${role}-${Math.random().toString(36).slice(2, 7)}`,
    role,
    name,
    email,
    table: "Users",
    cols,
  };
};

// UI rows (names/emails only for display)
const baseRowsForUi: RoleRow[] = [
  seedRole("superadmin", "Super Admin", "superadmin@fintrade.com"),
  seedRole("admin", "Admin", "admin@fintrade.com"),
  seedRole("worker", "Worker", "worker@fintrade.com"),
];

const ADMIN_API_BASE =
  import.meta.env.VITE_ADMIN_API_BASE || "https://admin.daimondrock-ai.com";

/* ---------------- helpers ---------------- */
function exportJson(payload: RoleRow[]) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "role-column-permissions.json";
  a.click();
  URL.revokeObjectURL(url);
}

const pill =
  "px-2.5 py-1 rounded-md text-xs font-medium transition border border-gray-200";
const active = "bg-white text-gray-900 shadow";
const inactive = "text-gray-700 bg-gray-50";

/* ---------------- Component ---------------- */

const PermissionSettings: React.FC = () => {
  // Start with UI base; then hydrate columns from backend
  const [rows, setRows] = useState<RoleRow[]>(() => baseRowsForUi);
  const token = useMemo(() => localStorage.getItem("adminToken") || "", []);

  // Load role->columns from backend
  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(
          `${ADMIN_API_BASE}/api/admin/column-permissions`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const roles = (res.data?.roles || []) as Array<{
          role: Role;
          columns: string[];
        }>;

        setRows((prev) =>
          prev.map((r) => {
            const server = roles.find((s) => s.role === r.role);
            if (!server) return r;
            const cols: Record<string, boolean> = {};
            ALL_COLUMNS.forEach((c) => {
              cols[c] = server.columns.includes(c);
            });
            return { ...r, cols };
          })
        );
      } catch (e) {
        console.error("Failed to load column permissions", e);
      }
    })();
  }, [token]);

  const toggle = (roleId: string, col: string) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === roleId ? { ...r, cols: { ...r.cols, [col]: !r.cols[col] } } : r
      )
    );
  };

  const setAll = (roleId: string, value: boolean) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== roleId) return r;
        const next = { ...r.cols };
        ALL_COLUMNS.forEach((c) => (next[c] = value));
        return { ...r, cols: next };
      })
    );
  };

  async function handleSave(payload: RoleRow[]) {
    try {
      // Confirm with SweetAlert2
      const { isConfirmed } = await Swal.fire({
        title: "Save changes?",
        text: "This will update column visibility for each role.",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Save",
        cancelButtonText: "Cancel",
        confirmButtonColor: "#4F46E5",
        reverseButtons: true,
        focusCancel: true,
      });
      if (!isConfirmed) return;

      const roles = payload.map((r) => ({
        role: r.role,
        columns: ALL_COLUMNS.filter((c) => r.cols[c]),
      }));

      await axios.put(
        `${ADMIN_API_BASE}/api/admin/column-permissions`,
        { roles },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      await Swal.fire({
        icon: "success",
        title: "Saved",
        text: "Changes saved successfully.",
        confirmButtonColor: "#4F46E5",
      });
    } catch (e: any) {
      console.error("Save column permissions failed", e);
      await Swal.fire({
        icon: "error",
        title: "Save failed",
        text:
          e?.response?.data?.message ||
          "Failed to save. Check console for details.",
        confirmButtonColor: "#EF4444",
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-md shadow-sm overflow-hidden">
        {/* Header area */}
        <div className="px-4 sm:px-6 pt-4 pb-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-sm sm:text-base font-semibold text-gray-900">
                Column Permissions
              </div>
              <div className="text-[11px] text-gray-500">
                Configure which columns users can see.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => exportJson(rows)}
                className="inline-flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-medium px-3 py-2 rounded-md"
              >
                <Download className="w-4 h-4" />
                Export
              </button>
              <button
                onClick={() => handleSave(rows)}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-3 py-2 rounded-md"
              >
                <Save className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          </div>
        </div>

        {/* Column header bar */}
        <div className="px-4 sm:px-6 pb-3">
          <div className="rounded-md bg-gray-50 border border-gray-100 px-4 py-3 text-xs font-medium text-gray-600">
            <div className="grid grid-cols-12 items-center">
              <div className="col-span-12 md:col-span-4">User</div>
              <div className="col-span-12 md:col-span-2 text-center">Table</div>
              <div className="col-span-12 md:col-span-6">Columns</div>
            </div>
          </div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-gray-100">
          {rows.map((u) => {
            const allOn = Object.values(u.cols).every(Boolean);
            return (
              <div key={u.id} className="px-4 sm:px-6 py-5 bg-white">
                <div className="grid grid-cols-12 gap-4">
                  {/* USER */}
                  <div className="col-span-12 md:col-span-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-semibold grid place-items-center">
                        {u.name.slice(0, 1)}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-gray-900">
                          {u.name}
                        </div>
                        <div className="text-xs text-gray-500">{u.email}</div>
                        <div className="mt-2">
                          <label className="inline-flex items-center gap-2 text-xs text-gray-600">
                            <input
                              type="checkbox"
                              checked={allOn}
                              onChange={(e) => setAll(u.id, e.target.checked)}
                              className="h-4 w-4 rounded border-gray-300"
                            />
                            Select all
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* TABLE */}
                  <div className="col-span-12 md:col-span-2 grid place-items-center">
                    <div className="text-sm text-gray-900">{u.table}</div>
                  </div>

                  {/* COLUMNS */}
                  <div className="col-span-12 md:col-span-6">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-2">
                      {ALL_COLUMNS.map((col) => (
                        <label
                          key={col}
                          className="inline-flex items-center gap-2 text-sm text-gray-700"
                        >
                          <input
                            type="checkbox"
                            checked={!!u.cols[col]}
                            onChange={() => toggle(u.id, col)}
                            className="h-4 w-4 rounded border-gray-300"
                          />
                          {col}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PermissionSettings;
