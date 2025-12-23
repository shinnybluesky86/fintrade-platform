import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { Plus, Edit2, Trash2 } from "lucide-react";
import axios from "axios";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.css";

const ADMIN_API_BASE =
  import.meta.env.VITE_ADMIN_API_BASE || "https://admin.daimondrock-ai.com";

type Group = {
  _id: string;
  name: string;
  status?: "Active" | "Inactive";
  createdAt?: string;
  updatedAt?: string;
};

const StatusBadge: React.FC<{ status?: "Active" | "Inactive" }> = ({
  status = "Active",
}) => {
  const cls =
    status === "Active"
      ? "bg-emerald-50 text-emerald-700"
      : "bg-gray-100 text-gray-600";
  return (
    <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${cls}`}>
      {status}
    </span>
  );
};

const GroupList: React.FC = () => {
  const token = useMemo(() => localStorage.getItem("adminToken") || "", []);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${ADMIN_API_BASE}/api/admin/permission-groups`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setGroups(res.data?.groups || []);
    } catch (e) {
      console.error("Failed to fetch groups", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addNew = async () => {
    const { value: name, isConfirmed } = await Swal.fire({
      title: "Add New Group",
      input: "text",
      inputLabel: "Group name",
      inputPlaceholder: "e.g., Admin",
      inputAttributes: { "aria-label": "Group name" },
      showCancelButton: true,
      confirmButtonText: "Create",
      confirmButtonColor: "#16a34a",
      reverseButtons: true,
      focusCancel: true,
      preConfirm: (v) => {
        if (!v || !v.trim()) {
          Swal.showValidationMessage("Please enter a group name.");
        }
        return v?.trim();
      },
    });
    if (!isConfirmed || !name) return;

    try {
      const res = await axios.post(
        `${ADMIN_API_BASE}/api/admin/permission-groups`,
        { name, status: "Active" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setGroups((g) => [...g, res.data?.group]);
      await Swal.fire({
        icon: "success",
        title: "Created",
        text: "Group created successfully.",
        confirmButtonColor: "#4F46E5",
      });
    } catch (e: any) {
      await Swal.fire({
        icon: "error",
        title: "Failed",
        text: e?.response?.data?.message || "Could not create group.",
      });
    }
  };

  const editOne = async (g: Group) => {
    const { value: name, isConfirmed } = await Swal.fire({
      title: "Rename Group",
      input: "text",
      inputLabel: "Group name",
      inputValue: g.name,
      showCancelButton: true,
      confirmButtonText: "Save",
      confirmButtonColor: "#4F46E5",
      reverseButtons: true,
      focusCancel: true,
      preConfirm: (v) => {
        if (!v || !v.trim()) {
          Swal.showValidationMessage("Please enter a group name.");
        }
        return v?.trim();
      },
    });
    if (!isConfirmed || !name || name === g.name) return;

    const prev = groups;
    setGroups((list) =>
      list.map((x) => (x._id === g._id ? { ...x, name } : x))
    );

    try {
      await axios.patch(
        `${ADMIN_API_BASE}/api/admin/permission-groups/${g._id}`,
        { name },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await Swal.fire({
        icon: "success",
        title: "Updated",
        text: "Group renamed.",
        confirmButtonColor: "#4F46E5",
      });
    } catch (e: any) {
      setGroups(prev);
      await Swal.fire({
        icon: "error",
        title: "Failed",
        text: e?.response?.data?.message || "Could not update group.",
      });
    }
  };

  const deleteOne = async (g: Group) => {
    const { isConfirmed } = await Swal.fire({
      title: `Delete "${g.name}"?`,
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#EF4444",
      reverseButtons: true,
      focusCancel: true,
    });
    if (!isConfirmed) return;

    const prev = groups;
    setGroups((list) => list.filter((x) => x._id !== g._id));
    try {
      await axios.delete(
        `${ADMIN_API_BASE}/api/admin/permission-groups/${g._id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await Swal.fire({
        icon: "success",
        title: "Deleted",
        text: "Group removed.",
        confirmButtonColor: "#4F46E5",
      });
    } catch (e: any) {
      setGroups(prev);
      await Swal.fire({
        icon: "error",
        title: "Failed",
        text: e?.response?.data?.message || "Could not delete group.",
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="px-4 sm:px-5 py-4 flex items-center justify-between">
          <div>
            <div className="font-semibold text-gray-900">Group List</div>
            <div className="text-xs text-gray-500">
              1 - {groups.length} of {groups.length}
            </div>
          </div>
          <button
            onClick={addNew}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm px-3 py-2 rounded-md"
          >
            <Plus className="h-4 w-4" />
            Add New
          </button>
        </div>

        <div className="px-4 sm:px-5 pb-4">
          <div className="overflow-x-auto">
            <table className="min-w-[700px] w-full text-sm">
              <thead>
                <tr className="border-y border-gray-200 bg-gray-50">
                  <th className="px-3 py-2 text-left w-12">#</th>
                  <th className="px-3 py-2 text-left">Group Name</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-left w-36">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-4 text-gray-500">
                      Loading…
                    </td>
                  </tr>
                ) : groups.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-4 text-gray-500">
                      No groups yet.
                    </td>
                  </tr>
                ) : (
                  groups.map((g, i) => (
                    <tr
                      key={g._id}
                      className="border-b border-gray-100 hover:bg-gray-50"
                    >
                      <td className="px-3 py-2">{i + 1}</td>
                      <td className="px-3 py-2">
                        <button
                          className="text-indigo-600 hover:underline"
                          title={g.name}
                          onClick={() => editOne(g)}
                        >
                          {g.name}
                        </button>
                      </td>
                      <td className="px-3 py-2">
                        <StatusBadge status={g.status || "Active"} />
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-3 text-gray-600">
                          <button
                            className="p-1 hover:text-indigo-600"
                            title="Edit"
                            onClick={() => editOne(g)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            className="p-1 hover:text-rose-600"
                            title="Delete"
                            onClick={() => deleteOne(g)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GroupList;
