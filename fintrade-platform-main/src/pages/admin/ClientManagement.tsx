// app/pages/admin/ClientManagement.tsx
import type React from "react";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  XCircle,
  BarChart3,
  DollarSign,
  FileText,
  Users,
  Activity,
  Layers,
  ClipboardList,
  Database,
  Percent,
  MapPin,
  Facebook,
  Linkedin,
  Instagram,
  Twitter,
  Edit3,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";

type Stats = {
  openOrders: number;
  closedOrders: number;
  pendingOrders: number;
  totalDeposit: number;
  balance: number;
  equity: number;
  pl: number;
  usedMargin: number;
  freeMargin: number;
  bonus: number;
  credit: number;
  marginLevel: string;
};

const ADMIN_API_BASE =
  import.meta.env.VITE_ADMIN_API_BASE || "https://admin.daimondrock-ai.com";

const ClientManagement: React.FC = () => {
  const { id } = useParams(); // account _id
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [account, setAccount] = useState<any>(null);
  const [stats, setStats] = useState<Stats | null>(null);

  // toolbar: prev/next + search (search across current dashboard users set)
  const [prevMeta, setPrevMeta] = useState<{ id: string; name: string } | null>(
    null
  );
  const [nextMeta, setNextMeta] = useState<{ id: string; name: string } | null>(
    null
  );
  const [searchBy, setSearchBy] = useState<"id" | "name" | "phone" | "email">(
    "id"
  );
  const [query, setQuery] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("adminToken");
        const res = await fetch(`${ADMIN_API_BASE}/api/admin/accounts/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (data.success) {
          setUser(data.user);
          setAccount(data.account);
          setStats(data.stats);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  // load neighbors for prev/next, using same dataset (Dashboard Users)
  const loadNeighbors = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(
        `${ADMIN_API_BASE}/api/admin/active-users/neighbors/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (data?.success) {
        setPrevMeta(data.prev);
        setNextMeta(data.next);
      } else {
        setPrevMeta(null);
        setNextMeta(null);
      }
    } catch {
      setPrevMeta(null);
      setNextMeta(null);
    }
  };

  useEffect(() => {
    if (id) loadNeighbors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // search within dashboard users (same dataset & sort)
  const doSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;
    try {
      const token = localStorage.getItem("adminToken");
      const url = new URL(`${ADMIN_API_BASE}/api/admin/active-users/find-one`);
      url.searchParams.set("search", query.trim());
      url.searchParams.set("searchBy", searchBy);
      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data?.success && data?.id) {
        navigate(`/admin/accounts/${data.id}`);
      } else {
        // no result; stay put
      }
    } catch (err) {
      console.error("search failed", err);
    }
  };

  const goPrev = () => {
    if (prevMeta?.id) navigate(`/admin/accounts/${prevMeta.id}`);
  };
  const goNext = () => {
    if (nextMeta?.id) navigate(`/admin/accounts/${nextMeta.id}`);
  };

  // Loading state
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-blue-600 font-outfit">
        Loading…
      </div>
    );

  // No data state
  if (!user || !account)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-blue-600 font-outfit">
        No data found
      </div>
    );

  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "—";
  const roleTitle = user?.bio || user?.salesStatus || "—";
  const location = [user?.city, user?.state, user?.country]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="p-6 bg-gray-50 min-h-screen font-outfit">
      {/* Toolbar: Prev/Next (left) + search (right) */}
      <div className="mb-3 flex items-center gap-2 justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={goPrev}
            disabled={!prevMeta}
            className={`inline-flex items-center gap-2 h-9 px-3 rounded-md border ${
              prevMeta
                ? "bg-white text-gray-800 border-gray-300 hover:bg-gray-50"
                : "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
            }`}
            title={prevMeta?.name ? `Prev: ${prevMeta.name}` : "No previous"}
          >
            <ChevronLeft className="w-4 h-4" />
            Prev
          </button>
          <button
            onClick={goNext}
            disabled={!nextMeta}
            className={`inline-flex items-center gap-2 h-9 px-3 rounded-md border ${
              nextMeta
                ? "bg-white text-gray-800 border-gray-300 hover:bg-gray-50"
                : "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
            }`}
            title={nextMeta?.name ? `Next: ${nextMeta.name}` : "No next"}
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={doSearch} className="flex items-center gap-2">
          <select
            value={searchBy}
            onChange={(e) =>
              setSearchBy(e.target.value as "id" | "name" | "phone" | "email")
            }
            className="h-9 rounded-md border border-gray-300 px-2 text-sm text-gray-900 bg-white"
          >
            <option value="id">ID</option>
            <option value="name">Name</option>
            <option value="phone">Phone</option>
            <option value="email">Email</option>
          </select>
          <div className="relative">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search in Dashboard Users…"
              className="h-9 rounded-md border border-gray-300 pl-8 pr-2 text-sm text-gray-900 bg-white placeholder:text-gray-500"
            />
            <Search className="w-4 h-4 absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>
          <button
            type="submit"
            className="h-9 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-3"
          >
            Search
          </button>
        </form>
      </div>

      {/* Outer white container box */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 md:p-6">
        {/* Page title inside the box */}
        <div className="mb-4">
          <h2 className="text-[18px] md:text-lg font-semibold text-gray-900">
            Client Management
          </h2>
        </div>

        {/* HERO: avatar + name + socials */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm mb-6">
          <div className="px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full overflow-hidden ring-1 ring-gray-200">
                {user?.profilePicture ? (
                  <img
                    src={user.profilePicture}
                    alt={fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-blue-100 text-blue-700 font-semibold">
                    {fullName
                      .split(" ")
                      .map((s: string) => s.charAt(0))
                      .slice(0, 2)
                      .join("")}
                  </div>
                )}
              </div>
              <div>
                <div className="text-base font-semibold text-gray-900">
                  {fullName}
                </div>

                {/* Sales Status | Country line */}
                <div className="flex items-center text-sm text-gray-600">
                  <span className="truncate">{roleTitle}</span>
                  <span className="mx-3 text-gray-300">|</span>
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-gray-600" />
                    <span className="truncate">
                      {location || user?.country || "—"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Black outlined social icons, plus Edit */}
            <div className="flex items-center gap-2">
              <OutlineIcon ariaLabel="Facebook">
                <Facebook className="w-4 h-4" />
              </OutlineIcon>
              <OutlineIcon ariaLabel="X / Twitter">
                <Twitter className="w-4 h-4" />
              </OutlineIcon>
              <OutlineIcon ariaLabel="LinkedIn">
                <Linkedin className="w-4 h-4" />
              </OutlineIcon>
              <OutlineIcon ariaLabel="Instagram">
                <Instagram className="w-4 h-4" />
              </OutlineIcon>
              <EditButton />
            </div>
          </div>
          <div className="border-t border-gray-200" />
        </div>

        {/* PERSONAL INFORMATION */}
        <CardWithHeader title="Personal Information">
          <div className="pl-6 pr-4 py-5">
            <div className="max-w-3xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-16 gap-y-6">
                <KeyVal k="First Name" v={user?.lastName || "—"} />
                <KeyVal k="Last Name" v={user?.firstName || "—"} />
                <KeyVal k="Email address" v={user?.email || "—"} />
                <KeyVal k="Phone" v={user?.phone || "—"} />
                <div className="sm:col-span-2">
                  <KeyVal k="Bio" v={roleTitle || "—"} />
                </div>
              </div>
            </div>
          </div>
        </CardWithHeader>

        {/* WALLET box */}
        {stats && (
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm mb-6">
            <div className="px-4 pt-4 pb-3">
              <h3 className="text-[15px] font-semibold text-gray-900">
                Wallet
              </h3>
            </div>
            <div className="border-t border-gray-200" />
            <div className="p-4">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <Stat
                  title="Open Orders"
                  value={stats.openOrders}
                  icon={ClipboardList}
                />
                <Stat
                  title="Closed Orders"
                  value={stats.closedOrders}
                  icon={FileText}
                />
                <Stat
                  title="Pending Orders"
                  value={stats.pendingOrders}
                  icon={Users}
                />
                <Stat
                  title="Total Deposit"
                  value={stats.totalDeposit}
                  icon={Database}
                />
                <Stat title="Balance" value={stats.balance} icon={DollarSign} />
                <Stat title="Equity" value={stats.equity} icon={Layers} />
                <Stat title="P/L" value={stats.pl} icon={Activity} />
                <Stat
                  title="Used Margin"
                  value={stats.usedMargin}
                  icon={BarChart3}
                />
                <Stat
                  title="Free Margin"
                  value={stats.freeMargin}
                  icon={BarChart3}
                />
                <Stat title="Bonus" value={stats.bonus} icon={DollarSign} />
                <Stat title="Credit" value={stats.credit} icon={DollarSign} />
                <Stat
                  title="Margin Level"
                  value={stats.marginLevel}
                  icon={Percent}
                />
              </div>
            </div>
          </div>
        )}
        {/* ADDRESS */}
        <CardWithHeader title="Address">
          <div className="pl-6 pr-4 py-5">
            <div className="max-w-3xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-16 gap-y-6">
                <KeyVal k="Country" v={user?.country || "—"} />
                <KeyVal
                  k="City/State"
                  v={
                    [user?.city, user?.state].filter(Boolean).length
                      ? `${user?.city || ""}${
                          user?.city && user?.state ? ", " : ""
                        }${user?.state || ""}`
                      : "—"
                  }
                />
                <KeyVal k="Postal Code" v={user?.zip || "—"} />
                <KeyVal k="TAX ID" v={user?.taxId || "—"} />
              </div>
            </div>
          </div>
        </CardWithHeader>

        {/* VERIFICATION (KYC only) */}
        <CardWithHeader title="Verification">
          <div className="px-6 py-5">
            <div className="flex flex-wrap gap-2">
              <StatusBadge label="KYC" ok={!!account?.verified} />
            </div>
          </div>
        </CardWithHeader>
      </div>
    </div>
  );
};

export default ClientManagement;

/* ---------------------------- */
/* Small, focused building blocks */
/* ---------------------------- */

const Stat: React.FC<{
  title: string;
  value: string | number;
  icon: React.ElementType;
}> = ({ title, value, icon: Icon }) => (
  <div className="bg-white rounded-md shadow-sm px-3 py-2 flex items-center gap-2 h-[55px] border border-gray-100">
    <div className="text-blue-600">
      <Icon className="w-4 h-4" strokeWidth={2} />
    </div>
    <div>
      <div className="text-[11px] text-gray-500">{title}</div>
      <div className="text-sm font-semibold text-gray-900">{value}</div>
    </div>
  </div>
);

/* Hoisted button for outlined social icons */
function OutlineIcon({
  ariaLabel,
  children,
}: {
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-label={ariaLabel}
      className="w-10 h-10 rounded-full border border-gray-300 text-gray-900 hover:bg-gray-50 flex items-center justify-center"
    >
      {children}
    </button>
  );
}

const EditButton = () => (
  <button className="flex items-center gap-2 px-4 h-9 rounded-full border border-gray-300 text-gray-700 hover:bg-gray-50">
    <Edit3 className="w-4 h-4" />
    <span className="text-sm font-medium">Edit</span>
  </button>
);

/** Card shell with header and divider */
const CardWithHeader: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => (
  <div className="bg-white border border-gray-200 rounded-xl shadow-sm mb-6">
    <div className="px-4 pt-4 pb-3 flex items-center justify-between">
      <h3 className="text-[15px] font-semibold text-gray-900">{title}</h3>
      <EditButton />
    </div>
    <div className="border-t border-gray-200" />
    {children}
  </div>
);

/** Key-value item (small label, simple value) */
const KeyVal: React.FC<{ k: string; v: string }> = ({ k, v }) => (
  <div>
    <div className="text-[11px] text-gray-500 mb-1">{k}</div>
    <div className="text-sm text-gray-900">{v || "—"}</div>
  </div>
);

/** Verification pill */
const StatusBadge: React.FC<{ label: string; ok: boolean }> = ({
  label,
  ok,
}) => (
  <div
    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium ${
      ok
        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
        : "bg-rose-50 border-rose-200 text-rose-700"
    }`}
  >
    {ok ? (
      <CheckCircle2 className="w-4 h-4" />
    ) : (
      <XCircle className="w-4 h-4" />
    )}
    {label}
  </div>
);
