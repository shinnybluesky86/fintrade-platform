import type React from "react";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Save } from "lucide-react";
import clsx from "clsx";

const ADMIN_API_BASE =
  import.meta.env.VITE_ADMIN_API_BASE || "https://admin.daimondrock-ai.com";

type FilterKeys =
  | "searchBy"
  | "comments"
  | "country"
  | "status"
  | "owner"
  | "offerName"
  | "affiliate";

type FilterRow = {
  id: string; // userId
  name: string;
  email: string;
  page: "Leads";
  filters: Record<FilterKeys, boolean>;
};

const pill =
  "px-2.5 py-1 rounded-md text-xs font-medium transition border border-gray-200";
const active = "bg-indigo-600 text-white shadow";
const inactive = "text-gray-700 bg-gray-50";

const Toggle: React.FC<{
  checked: boolean;
  onChange: () => void;
}> = ({ checked, onChange }) => (
  <button
    type="button"
    onClick={onChange}
    className={[
      "inline-flex h-5 w-9 items-center rounded-full transition",
      checked ? "bg-indigo-600" : "bg-gray-300",
    ].join(" ")}
  >
    <span
      className={[
        "h-4 w-4 rounded-full bg-white shadow transform transition",
        checked ? "translate-x-4" : "translate-x-1",
      ].join(" ")}
    />
  </button>
);

const PermissionFilters: React.FC = () => {
  const token = useMemo(() => localStorage.getItem("adminToken") || "", []);
  const [rows, setRows] = useState<FilterRow[]>([]);
  const [saving, setSaving] = useState(false);

  // seed UI while loading (so it looks like the screenshot)
  useEffect(() => {
    setRows([
      {
        id: "seed-admin",
        name: "Admin",
        email: "admin@gmail.com",
        page: "Leads",
        filters: {
          searchBy: false,
          comments: false,
          country: false,
          status: false,
          owner: false,
          offerName: false,
          affiliate: false,
        },
      },
      {
        id: "seed-abdalla",
        name: "abdalla higaze",
        email: "abuhaligaze@gmail.com",
        page: "Leads",
        filters: {
          searchBy: true,
          comments: true,
          country: true,
          status: true,
          owner: true,
          offerName: false,
          affiliate: true,
        },
      },
      {
        id: "seed-sample",
        name: "Sample Connection updated",
        email: "c@pmail.com",
        page: "Leads",
        filters: {
          searchBy: false,
          comments: false,
          country: false,
          status: false,
          owner: false,
          offerName: false,
          affiliate: false,
        },
      },
    ]);
  }, []);

  // Load real data (if your backend has it)
  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(
          `${ADMIN_API_BASE}/api/admin/filter-permissions`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (Array.isArray(res.data?.rows)) {
          // Expecting: [{id,name,email,page,filters:{...}}]
          setRows(res.data.rows);
        }
      } catch {
        // quietly keep seeds if endpoint not ready
      }
    })();
  }, [token]);

  const setFilter = (id: string, key: FilterKeys, val: boolean) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, filters: { ...r.filters, [key]: val } } : r
      )
    );
  };

  const save = async () => {
    try {
      setSaving(true);
      await axios.put(
        `${ADMIN_API_BASE}/api/admin/filter-permissions`,
        { rows },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Filter permissions saved.");
    } catch (e: any) {
      alert(
        e?.response?.data?.message ||
          "Failed to save filter permissions. Check console."
      );
      // eslint-disable-next-line no-console
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header card like screenshot */}
      <div className="bg-white rounded-md shadow-sm overflow-hidden border border-gray-100">
        <div className="px-4 sm:px-6 py-4 flex items-center justify-between">
          <div>
            <div className="text-sm sm:text-base font-semibold text-gray-900">
              Filter Permissions
            </div>
            <div className="text-[11px] text-gray-500">
              Configure role-based access control for system filters.
            </div>
          </div>
          <button
            onClick={save}
            disabled={saving}
            className={clsx(pill, active, saving && "opacity-60")}
          >
            <Save className="w-4 h-4 inline mr-1" />
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>

        {/* header-like strip */}
        <div className="px-4 sm:px-6 pb-3">
          <div className="rounded-md bg-gray-50 border border-gray-100 px-4 py-3 text-xs font-medium text-gray-600">
            <div className="grid grid-cols-12 items-center">
              <div className="col-span-5 md:col-span-4">User</div>
              <div className="col-span-2 md:col-span-2 text-center">Page</div>
              <div className="col-span-5 md:col-span-6">Filters</div>
            </div>
          </div>
        </div>

        {/* rows */}
        <div className="divide-y divide-gray-100">
          {rows.map((u) => (
            <div key={u.id} className="px-4 sm:px-6 py-5 bg-white">
              <div className="grid grid-cols-12 gap-4">
                {/* user */}
                <div className="col-span-5 md:col-span-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-semibold grid place-items-center">
                      {u.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-900">
                        {u.name}
                      </div>
                      <div className="text-xs text-gray-500">{u.email}</div>
                    </div>
                  </div>
                </div>

                {/* page */}
                <div className="col-span-2 md:col-span-2 grid place-items-center">
                  <div className="text-sm text-gray-900">{u.page}</div>
                </div>

                {/* filters */}
                <div className="col-span-5 md:col-span-6">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-3 text-sm text-gray-700">
                    <label className="inline-flex items-center gap-2">
                      <Toggle
                        checked={!!u.filters.searchBy}
                        onChange={() =>
                          setFilter(u.id, "searchBy", !u.filters.searchBy)
                        }
                      />
                      Search By
                    </label>

                    <label className="inline-flex items-center gap-2">
                      <Toggle
                        checked={!!u.filters.comments}
                        onChange={() =>
                          setFilter(u.id, "comments", !u.filters.comments)
                        }
                      />
                      Comments
                    </label>

                    <label className="inline-flex items-center gap-2">
                      <Toggle
                        checked={!!u.filters.country}
                        onChange={() =>
                          setFilter(u.id, "country", !u.filters.country)
                        }
                      />
                      Country
                    </label>

                    <label className="inline-flex items-center gap-2">
                      <Toggle
                        checked={!!u.filters.status}
                        onChange={() =>
                          setFilter(u.id, "status", !u.filters.status)
                        }
                      />
                      Status
                    </label>

                    <label className="inline-flex items-center gap-2">
                      <Toggle
                        checked={!!u.filters.owner}
                        onChange={() =>
                          setFilter(u.id, "owner", !u.filters.owner)
                        }
                      />
                      Owner
                    </label>

                    <label className="inline-flex items-center gap-2">
                      <Toggle
                        checked={!!u.filters.offerName}
                        onChange={() =>
                          setFilter(u.id, "offerName", !u.filters.offerName)
                        }
                      />
                      Offer Name
                    </label>

                    <label className="inline-flex items-center gap-2">
                      <Toggle
                        checked={!!u.filters.affiliate}
                        onChange={() =>
                          setFilter(u.id, "affiliate", !u.filters.affiliate)
                        }
                      />
                      Affiliate
                    </label>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {rows.length === 0 && (
            <div className="px-4 sm:px-6 py-6 text-sm text-gray-500">
              No users to show.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PermissionFilters;
