import type React from "react";
import { Fragment, useEffect, useMemo, useState } from "react";
import {
  Plus,
  FileBadge2,
  IdCard,
  Home,
  UserSquare2,
  Edit2,
  ShieldCheck,
  ChevronDown,
  Trash2,
  X,
} from "lucide-react";
import { Dialog, Transition } from "@headlessui/react";
import axios from "axios";
import Swal from "sweetalert2";

const ADMIN_API_BASE =
  import.meta.env.VITE_ADMIN_API_BASE || "https://admin.daimondrock-ai.com";

/* ---------- Common shells ---------- */
const SectionCard: React.FC<
  React.PropsWithChildren<{
    title: string;
    subtitle?: string;
    right?: React.ReactNode;
  }>
> = ({ title, subtitle, right, children }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-200">
    <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-gray-200">
      <div>
        <div className="flex items-center gap-2 text-gray-900 font-semibold">
          <FileBadge2 className="h-4 w-4 text-indigo-600" />
          {title}
        </div>
        {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {right}
    </div>
    <div className="p-4 sm:p-5">{children}</div>
  </div>
);

const Chip: React.FC<{
  tone?: "green" | "amber" | "gray";
  children: React.ReactNode;
}> = ({ tone = "green", children }) => {
  const tones =
    tone === "green"
      ? "bg-emerald-50 text-emerald-700"
      : tone === "amber"
        ? "bg-amber-50 text-amber-700"
        : "bg-gray-100 text-gray-700";
  return (
    <span
      className={`text-[11px] px-2 py-0.5 rounded-full ${tones} font-medium`}
    >
      {children}
    </span>
  );
};

const Switch: React.FC<{ checked: boolean; onChange: () => void }> = ({
  checked,
  onChange,
}) => (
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

/* ---------- Types ---------- */
type KycDoc = {
  _id: string;
  name: string;
  documentTypes: string[];
  required: boolean;
  enabled: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
};

/* ---------- Helpers ---------- */
const iconFor = (name: string) => {
  const n = name.toLowerCase();
  if (n.includes("government") || n.includes("id") || n.includes("passport"))
    return <IdCard className="h-5 w-5" />;
  if (n.includes("address") || n.includes("utility") || n.includes("bill"))
    return <Home className="h-5 w-5" />;
  if (n.includes("selfie") || n.includes("photo"))
    return <UserSquare2 className="h-5 w-5" />;
  return <FileBadge2 className="h-5 w-5" />;
};

/* ---------- Row ---------- */
const Row: React.FC<{
  doc: KycDoc;
  onToggleEnabled: (doc: KycDoc) => void;
  onDelete: (doc: KycDoc) => void;
  onEdit: (doc: KycDoc) => void;
}> = ({ doc, onToggleEnabled, onDelete, onEdit }) => (
  <div className="flex items-center justify-between gap-4 p-4 rounded-lg border border-gray-200">
    <div className="flex items-start gap-3">
      <div className="h-9 w-9 rounded-md bg-gray-100 text-gray-700 grid place-items-center">
        {iconFor(doc.name)}
      </div>
      <div>
        <div className="font-medium text-gray-900">{doc.name}</div>
        <div className="mt-0.5 flex flex-wrap gap-1">
          {doc.documentTypes?.length ? (
            doc.documentTypes.map((t, i) => (
              <Chip key={i} tone="gray">
                {t}
              </Chip>
            ))
          ) : (
            <span className="text-xs text-gray-500">No document types</span>
          )}
        </div>
      </div>
    </div>
    <div className="flex items-center gap-3">
      <Chip tone={doc.required ? "green" : "amber"}>
        {doc.required ? "Required" : "Optional"}
      </Chip>
      <Switch checked={doc.enabled} onChange={() => onToggleEnabled(doc)} />
      <button
        className="p-1.5 rounded-md hover:bg-gray-100"
        title="Edit"
        onClick={() => onEdit(doc)}
      >
        <Edit2 className="h-4 w-4 text-gray-500" />
      </button>
      <button
        className="p-1.5 rounded-md hover:bg-rose-50"
        title="Delete"
        onClick={() => onDelete(doc)}
      >
        <Trash2 className="h-4 w-4 text-rose-600" />
      </button>
    </div>
  </div>
);

/* ---------- Small component: Types input list ---------- */
const TypesEditor: React.FC<{
  values: string[];
  onChange: (next: string[]) => void;
}> = ({ values, onChange }) => {
  const [draft, setDraft] = useState("");

  const add = () => {
    const v = draft.trim();
    if (!v) return;
    const next = Array.from(new Set([...(values || []), v]));
    onChange(next);
    setDraft("");
  };

  const remove = (idx: number) => {
    const next = [...values];
    next.splice(idx, 1);
    onChange(next);
  };

  return (
    <div>
      <div className="flex gap-2">
        <input
          className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm bg-white text-gray-900 placeholder-gray-400"
          placeholder="e.g., Passport"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-indigo-600 text-white text-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        {values.map((t, i) => (
          <span
            key={`${t}-${i}`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 text-gray-800 text-xs"
          >
            {t}
            <button
              type="button"
              onClick={() => remove(i)}
              className="hover:text-rose-600"
              aria-label={`Remove ${t}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
};

/* ---------- Add modal ---------- */
const AddDocModal: React.FC<{
  open: boolean;
  setOpen: (v: boolean) => void;
  onCreate: (payload: {
    name: string;
    documentTypes: string[];
    required: boolean;
  }) => Promise<void>;
}> = ({ open, setOpen, onCreate }) => {
  const [name, setName] = useState("");
  const [types, setTypes] = useState<string[]>([]);
  const [required, setRequired] = useState(true);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      Swal.fire("Error", "Please enter a document name.", "error");
      return;
    }
    if (!types.length) {
      Swal.fire("Error", "Add at least one document type.", "error");
      return;
    }
    try {
      setSaving(true);
      await onCreate({
        name: name.trim(),
        documentTypes: types,
        required,
      });
      setName("");
      setTypes([]);
      setRequired(true);
      setOpen(false);
      Swal.fire("Success", "Document added successfully!", "success");
    } catch (e: any) {
      Swal.fire(
        "Error",
        e?.response?.data?.message || "Failed to add document",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Transition appear show={open} as={Fragment}>
      <Dialog
        as="div"
        className="fixed inset-0 z-[60]"
        onClose={() => setOpen(false)}
      >
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-150"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-100"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/30" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-150"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-100"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
                <Dialog.Title className="text-base font-semibold text-gray-900">
                  Add Document Type
                </Dialog.Title>

                <form onSubmit={submit} className="mt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Document name
                    </label>
                    <input
                      className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white text-gray-900 placeholder-gray-400"
                      placeholder="e.g., Government ID"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Document types
                    </label>
                    <TypesEditor values={types} onChange={setTypes} />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">
                      This document is
                    </span>
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRequired(true)}
                        className={`px-2 py-1 rounded-md text-xs border ${
                          required
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "border-gray-300 text-gray-700"
                        }`}
                      >
                        Required
                      </button>
                      <button
                        type="button"
                        onClick={() => setRequired(false)}
                        className={`px-2 py-1 rounded-md text-xs border ${
                          !required
                            ? "bg-amber-500 text-white border-amber-500"
                            : "border-gray-300 text-gray-700"
                        }`}
                      >
                        Optional
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      className="h-9 px-3 rounded-md border border-gray-300 text-sm text-gray-700"
                      onClick={() => setOpen(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="h-9 px-3 rounded-md bg-indigo-600 text-white text-sm disabled:opacity-60"
                    >
                      {saving ? "Saving…" : "Add Document"}
                    </button>
                  </div>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

/* ---------- Edit modal ---------- */
const EditDocModal: React.FC<{
  open: boolean;
  setOpen: (v: boolean) => void;
  doc: KycDoc | null;
  onUpdate: (
    id: string,
    payload: { name: string; documentTypes: string[]; required: boolean }
  ) => Promise<void>;
}> = ({ open, setOpen, doc, onUpdate }) => {
  const [name, setName] = useState(doc?.name || "");
  const [types, setTypes] = useState<string[]>(doc?.documentTypes || []);
  const [required, setRequired] = useState<boolean>(doc?.required ?? true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(doc?.name || "");
    setTypes(doc?.documentTypes || []);
    setRequired(doc?.required ?? true);
  }, [doc]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doc) return;
    if (!name.trim()) {
      Swal.fire("Error", "Please enter a document name.", "error");
      return;
    }
    if (!types.length) {
      Swal.fire("Error", "Add at least one document type.", "error");
      return;
    }
    try {
      setSaving(true);
      await onUpdate(doc._id, {
        name: name.trim(),
        documentTypes: types,
        required,
      });
      setOpen(false);
      Swal.fire("Success", "Document updated successfully!", "success");
    } catch (e: any) {
      Swal.fire(
        "Error",
        e?.response?.data?.message || "Failed to update document",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Transition appear show={open} as={Fragment}>
      <Dialog
        as="div"
        className="fixed inset-0 z-[60]"
        onClose={() => setOpen(false)}
      >
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-150"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-100"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/30" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-150"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-100"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
                <Dialog.Title className="text-base font-semibold text-gray-900">
                  Edit Document
                </Dialog.Title>

                <form onSubmit={submit} className="mt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Document name
                    </label>
                    <input
                      className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white text-gray-900 placeholder-gray-400"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Document types
                    </label>
                    <TypesEditor values={types} onChange={setTypes} />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">
                      This document is
                    </span>
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRequired(true)}
                        className={`px-2 py-1 rounded-md text-xs border ${
                          required
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "border-gray-300 text-gray-700"
                        }`}
                      >
                        Required
                      </button>
                      <button
                        type="button"
                        onClick={() => setRequired(false)}
                        className={`px-2 py-1 rounded-md text-xs border ${
                          !required
                            ? "bg-amber-500 text-white border-amber-500"
                            : "border-gray-300 text-gray-700"
                        }`}
                      >
                        Optional
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      className="h-9 px-3 rounded-md border border-gray-300 text-sm text-gray-700"
                      onClick={() => setOpen(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="h-9 px-3 rounded-md bg-indigo-600 text-white text-sm disabled:opacity-60"
                    >
                      {saving ? "Saving…" : "Save Changes"}
                    </button>
                  </div>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

/* ---------- Main ---------- */
const KycSettings: React.FC = () => {
  const [docs, setDocs] = useState<KycDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);
  const [editDoc, setEditDoc] = useState<KycDoc | null>(null);
  const [openEdit, setOpenEdit] = useState(false);

  const token = useMemo(() => localStorage.getItem("adminToken") || "", []);

  const fetchDocs = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${ADMIN_API_BASE}/api/kyc/docs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDocs(res.data.documents || []);
    } catch (err) {
      console.error("Fetch KYC docs error", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createDoc = async (payload: {
    name: string;
    documentTypes: string[];
    required: boolean;
  }) => {
    const res = await axios.post(`${ADMIN_API_BASE}/api/kyc/docs`, payload, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setDocs((d) => [res.data.document, ...d]);
  };

  const updateDoc = async (
    id: string,
    payload: { name: string; documentTypes: string[]; required: boolean }
  ) => {
    const res = await axios.patch(
      `${ADMIN_API_BASE}/api/kyc/docs/${id}`,
      payload,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const next = res.data.document as KycDoc;
    setDocs((list) => list.map((d) => (d._id === id ? next : d)));
  };

  const toggleEnabled = async (doc: KycDoc) => {
    const nextEnabled = !doc.enabled;

    // optimistic update
    setDocs((list) =>
      list.map((d) => (d._id === doc._id ? { ...d, enabled: nextEnabled } : d))
    );

    try {
      await axios.patch(
        `${ADMIN_API_BASE}/api/kyc/docs/${doc._id}`,
        { enabled: nextEnabled },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch {
      // revert
      setDocs((list) =>
        list.map((d) =>
          d._id === doc._id ? { ...d, enabled: doc.enabled } : d
        )
      );
      Swal.fire("Error", "Failed to update document", "error");
    }
  };

  const deleteDoc = async (doc: KycDoc) => {
    const result = await Swal.fire({
      title: `Delete "${doc.name}"?`,
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#6B7280",
      confirmButtonText: "Yes, delete it!",
    });

    if (!result.isConfirmed) return;

    const prev = docs;
    setDocs((list) => list.filter((d) => d._id !== doc._id));
    try {
      await axios.delete(`${ADMIN_API_BASE}/api/kyc/docs/${doc._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      Swal.fire("Deleted!", "Document has been deleted.", "success");
    } catch {
      setDocs(prev);
      Swal.fire("Error", "Failed to delete document", "error");
    }
  };

  const handleEdit = (doc: KycDoc) => {
    setEditDoc(doc);
    setOpenEdit(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left: dynamic list */}
      <div className="lg:col-span-2 space-y-4">
        <SectionCard
          title="Required Documents"
          subtitle="Configure what documents customers must provide"
          right={
            <button
              onClick={() => setOpenAdd(true)}
              className="inline-flex items-center gap-2 bg-indigo-600 text-white text-sm px-3 py-2 rounded-md shadow hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Document Type
            </button>
          }
        >
          {loading ? (
            <div className="text-sm text-gray-500">Loading…</div>
          ) : docs.length === 0 ? (
            <div className="text-sm text-gray-500">
              No documents yet. Click{" "}
              <span className="font-medium">Add Document Type</span> to create
              one.
            </div>
          ) : (
            <div className="space-y-3">
              {docs.map((d) => (
                <Row
                  key={d._id}
                  doc={d}
                  onToggleEnabled={toggleEnabled}
                  onDelete={deleteDoc}
                  onEdit={handleEdit}
                />
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Right: rules */}
      <RightRulesCard />

      {/* Modals */}
      <AddDocModal open={openAdd} setOpen={setOpenAdd} onCreate={createDoc} />
      <EditDocModal
        open={openEdit}
        setOpen={setOpenEdit}
        doc={editDoc}
        onUpdate={updateDoc}
      />
    </div>
  );
};

/* ---------- Right panel ---------- */
const RightRulesCard: React.FC = () => {
  const [autoApprove, setAutoApprove] = useState(false);
  const [manualReview, setManualReview] = useState(true);
  const [expiryCheck] = useState("Check expiry dates");
  const [timeout] = useState("24 hours");

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2 font-semibold text-gray-900">
            <ShieldCheck className="h-4 w-4 text-amber-600" />
            Verification Rules
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Configure verification settings
          </p>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <div className="text-sm font-medium text-gray-800">
              Auto-approve documents
            </div>
            <p className="text-xs text-gray-500">
              Automatically approve documents that pass AI verification
            </p>
            <div className="mt-2">
              <input
                type="checkbox"
                checked={autoApprove}
                onChange={() => setAutoApprove(!autoApprove)}
                className="h-4 w-4 text-indigo-600"
              />
            </div>
          </div>

          <div className="border-t pt-5">
            <div className="text-sm font-medium text-gray-800">
              Require manual review
            </div>
            <p className="text-xs text-gray-500">
              All documents require manual admin approval
            </p>
            <div className="mt-2">
              <input
                type="checkbox"
                checked={manualReview}
                onChange={() => setManualReview(!manualReview)}
                className="h-4 w-4 text-indigo-600"
              />
            </div>
          </div>

          <div className="border-t pt-5">
            <div className="text-sm font-medium text-gray-800">
              Document expiry check
            </div>
            <div className="mt-2">
              <button className="w-full inline-flex items-center justify-between border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-700">
                {expiryCheck}
                <ChevronDown className="h-4 w-4 text-gray-500" />
              </button>
            </div>
          </div>

          <div className="border-t pt-5">
            <div className="text-sm font-medium text-gray-800">
              Verification timeout
            </div>
            <div className="mt-2">
              <button className="w-full inline-flex items-center justify-between border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-700">
                {timeout}
                <ChevronDown className="h-4 w-4 text-gray-500" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KycSettings;
