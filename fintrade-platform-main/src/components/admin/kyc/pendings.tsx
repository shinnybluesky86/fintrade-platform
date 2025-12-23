import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { Search, Filter, CheckCircle2, XCircle, Eye } from "lucide-react";
import { Dialog } from "@headlessui/react";
import Swal from "sweetalert2";

const ADMIN_API_BASE =
  import.meta.env.VITE_ADMIN_API_BASE || "https://admin.daimondrock-ai.com";
const FILE_BASE = import.meta.env.VITE_USER_API_BASE || "https://daimondrock-ai.com";

type DocStatus =
  | "Uploaded"
  | "Approved"
  | "Review"
  | "Missing"
  | "Flagged"
  | "Rejected";
type FinalStatus = "Pending" | "Approved" | "Rejected";

type Submission = {
  mongoId: string;
  accountId?: string;
  userId?: string;
  name?: string;
  email?: string;
  createdAt: string;
  updatedAt?: string;
  finalStatus: FinalStatus;
  decidedAt?: string | null;
  items: {
    docId: string;
    docName: string;
    selectedType?: string;
    filePath: string;
    status: DocStatus;
  }[];
};

const dot = (status: DocStatus) => {
  const map: Record<DocStatus, string> = {
    Uploaded: "text-emerald-600",
    Approved: "text-emerald-600",
    Review: "text-amber-500",
    Missing: "text-rose-500",
    Flagged: "text-orange-500",
    Rejected: "text-rose-500",
  };
  return (
    <span
      className={`inline-block h-2 w-2 rounded-full ${map[status]} bg-current`}
    />
  );
};

const Badge: React.FC<{
  children: React.ReactNode;
  tone?: "amber" | "gray" | "indigo" | "green" | "red";
}> = ({ children, tone = "gray" }) => {
  const base = "text-[11px] px-2 py-0.5 rounded-full font-medium";
  const style =
    tone === "amber"
      ? "bg-amber-50 text-amber-700"
      : tone === "indigo"
        ? "bg-indigo-50 text-indigo-700"
        : tone === "green"
          ? "bg-emerald-50 text-emerald-700"
          : tone === "red"
            ? "bg-rose-50 text-rose-700"
            : "bg-gray-100 text-gray-700";
  return <span className={`${base} ${style}`}>{children}</span>;
};

function fileUrl(p: string) {
  if (!p) return "";
  return p.startsWith("http") ? p : `${FILE_BASE}${p}`;
}
function isPdf(path: string) {
  return /\.pdf($|\?)/i.test(path);
}
function formatTimeAgo(iso: string) {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const sec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (sec < 60) return "Submitted just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `Submitted ${min} minute${min > 1 ? "s" : ""} ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `Submitted ${hr} hour${hr > 1 ? "s" : ""} ago`;
  const dayNum = Math.floor(hr / 24);
  if (dayNum < 30) return `Submitted ${dayNum} day${dayNum > 1 ? "s" : ""} ago`;
  const d = new Date(ts);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const hours = String(d.getUTCHours()).padStart(2, "0");
  const minutes = String(d.getUTCMinutes()).padStart(2, "0");
  const seconds = String(d.getUTCSeconds()).padStart(2, "0");
  return `Submitted on ${day}/${month}/${year} ${hours}:${minutes}:${seconds} UTC`;
}

/* ------------------------ Viewer Modal ------------------------ */
const ViewerModal: React.FC<{
  open: boolean;
  onClose: () => void;
  submission: Submission | null;
}> = ({ open, onClose, submission }) => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [submission?.mongoId]);

  if (!submission) return null;

  const items = submission.items || [];
  const active = items[idx];
  const url = active ? fileUrl(active.filePath) : "";

  return (
    <Dialog open={open} onClose={onClose} className="relative z-[70]">
      <div className="fixed inset-0 bg-black/40" aria-hidden="true" />
      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <Dialog.Panel className="w-full max-w-5xl rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
              <Dialog.Title className="text-base font-semibold text-gray-900">
                Documents — {submission.name || "User"}
              </Dialog.Title>
              <button
                onClick={onClose}
                className="text-gray-600 hover:text-gray-900 text-xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-12 gap-0">
              {/* left list */}
              <div className="col-span-4 border-r border-gray-200 p-4 space-y-2 max-h-[70vh] overflow-auto">
                {items.map((it, i) => (
                  <button
                    key={`${it.docId}-${i}`}
                    onClick={() => setIdx(i)}
                    className={`w-full text-left rounded-lg p-3 border ${
                      i === idx
                        ? "border-indigo-500 bg-indigo-50"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="text-sm font-medium text-gray-900">
                      {it.docName}
                    </div>
                    <div className="text-xs text-gray-500">
                      {it.selectedType || "—"}
                    </div>
                    <div className="mt-1">
                      <Badge
                        tone={it.status === "Approved" ? "indigo" : "gray"}
                      >
                        {it.status}
                      </Badge>
                    </div>
                  </button>
                ))}
              </div>

              {/* right preview */}
              <div className="col-span-8 p-4">
                {!active ? (
                  <div className="text-sm text-gray-500">No document.</div>
                ) : isPdf(url) ? (
                  <embed
                    src={url}
                    type="application/pdf"
                    className="w-full h-[70vh] rounded border border-gray-200"
                  />
                ) : (
                  <div className="w-full h-[70vh] bg-gray-50 grid place-items-center rounded border border-gray-200 overflow-auto">
                    <img
                      src={url}
                      alt={active.docName}
                      className="max-w-full max-h-full"
                    />
                  </div>
                )}

                {active && (
                  <div className="flex items-center justify-between mt-3">
                    <div className="text-sm text-gray-600">
                      <span className="font-medium text-gray-800">
                        {active.docName}
                      </span>
                      {active.selectedType ? ` — ${active.selectedType}` : null}
                    </div>
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-600 text-sm"
                    >
                      Open in new tab
                    </a>
                  </div>
                )}
              </div>
            </div>
          </Dialog.Panel>
        </div>
      </div>
    </Dialog>
  );
};

/* ------------------------ Card ------------------------ */
const Card: React.FC<{
  s: Submission;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onView: (submission: Submission) => void;
}> = ({ s, onApprove, onReject, onView }) => {
  const timeAgo = useMemo(() => formatTimeAgo(s.createdAt), [s.createdAt]);
  const displayName = s.name || "User";
  const displayEmail = s.email || "—";

  const statusBadge =
    s.finalStatus === "Approved" ? (
      <Badge tone="green">Approved</Badge>
    ) : s.finalStatus === "Rejected" ? (
      <Badge tone="red">Rejected</Badge>
    ) : (
      <Badge>Pending</Badge>
    );

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <img
            className="h-10 w-10 rounded-full object-cover"
            src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
              displayName
            )}`}
            alt={displayName}
          />
          <div>
            <div className="font-semibold text-gray-900">{displayName}</div>
            <div className="text-xs text-gray-500">{displayEmail}</div>
            <div className="text-[11px] text-gray-500 mt-0.5">
              ID: {s.accountId ? `#${s.accountId}` : "—"}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">{statusBadge}</div>
      </div>

      <div className="mt-3 text-sm">
        {s.items.map((d, i) => (
          <div key={i} className="flex items-center justify-between py-1.5">
            <div className="text-gray-700">{d.docName}</div>
            <div className="flex items-center gap-2">
              {dot(d.status)}
              <span
                className={
                  d.status === "Approved"
                    ? "text-emerald-700"
                    : d.status === "Uploaded"
                      ? "text-emerald-700"
                      : d.status === "Review"
                        ? "text-amber-600"
                        : d.status === "Flagged"
                          ? "text-orange-600"
                          : "text-rose-600"
                }
              >
                {d.status}
              </span>
            </div>
          </div>
        ))}
        <div className="text-xs text-gray-500 mt-2">{timeAgo}</div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        {s.finalStatus === "Pending" ? (
          <>
            <button
              onClick={() => onApprove(s.mongoId)}
              className="inline-flex items-center gap-2 bg-emerald-500 text-white text-sm px-3 py-2 rounded-md hover:bg-emerald-600"
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve
            </button>
            <button
              onClick={() => onReject(s.mongoId)}
              className="inline-flex items-center gap-2 bg-rose-500 text-white text-sm px-3 py-2 rounded-md hover:bg-rose-600"
            >
              <XCircle className="h-4 w-4" />
              Reject
            </button>
          </>
        ) : null}

        <button
          onClick={() => onView(s)}
          className="ml-auto inline-flex items-center gap-2 border border-gray-300 text-gray-700 text-sm px-3 py-2 rounded-md hover:bg-gray-50"
          title="View documents"
        >
          <Eye className="h-4 w-4" />
          View
        </button>
      </div>
    </div>
  );
};

/* ------------------------ Page ------------------------ */
const PendingVerification: React.FC = () => {
  const [subs, setSubs] = useState<Submission[]>([]);
  const [viewSub, setViewSub] = useState<Submission | null>(null);
  const token = useMemo(() => localStorage.getItem("adminToken") || "", []);

  const load = async () => {
    const res = await fetch(`${ADMIN_API_BASE}/api/kyc/submissions`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setSubs(data.submissions || []);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const decide = async (id: string, action: "approve" | "reject") => {
    const result = await Swal.fire({
      title: `Are you sure?`,
      text: `Do you want to ${action} this submission?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: action === "approve" ? "#10B981" : "#EF4444",
      cancelButtonColor: "#6B7280",
      confirmButtonText: `Yes, ${action} it!`,
    });

    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`${ADMIN_API_BASE}/api/kyc/submissions/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action }),
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      await Swal.fire(
        "Success",
        `Submission has been ${action}d successfully.`,
        "success"
      );
      load();
    } catch (e: any) {
      Swal.fire("Error", e?.message || "Something went wrong", "error");
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-4 sm:px-5 py-4 flex items-center justify-between">
          <div>
            <div className="font-semibold text-gray-900">
              Pending Verification
            </div>
            <div className="text-xs text-gray-500">
              Documents awaiting admin review
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="h-4 w-4 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                placeholder="Search customers..."
                className="h-9 w-56 pl-7 pr-2 rounded-md border border-gray-300 text-sm bg-white"
              />
            </div>
            <button className="text-indigo-600 border border-indigo-600 inline-flex items-center gap-2 h-9 px-3 rounded-md text-sm">
              <Filter className="h-4 w-4" />
              Filter
            </button>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {subs.map((s) => (
          <Card
            key={s.mongoId}
            s={s}
            onApprove={(id) => decide(id, "approve")}
            onReject={(id) => decide(id, "reject")}
            onView={(sub) => setViewSub(sub)}
          />
        ))}
      </div>

      {/* viewer modal */}
      <ViewerModal
        open={!!viewSub}
        submission={viewSub}
        onClose={() => setViewSub(null)}
      />
    </div>
  );
};

export default PendingVerification;
