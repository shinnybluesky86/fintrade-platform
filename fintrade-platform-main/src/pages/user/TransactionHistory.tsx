// src/pages/user/TransactionHistoryPage.tsx
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import AvatarMenu from "@/components/user/avatarmenu";
import { ArrowLeftRight, Search } from "lucide-react";
import axios from "axios";

/** Detects current dark mode and reacts to changes */
const useIsDark = () => {
  const get = () =>
    document.documentElement.classList.contains("dark") ||
    localStorage.getItem("theme") === "dark" ||
    (!localStorage.getItem("theme") &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  const [isDark, setIsDark] = useState<boolean>(() => get());

  useEffect(() => {
    const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
    const update = () => setIsDark(get());

    mql?.addEventListener?.("change", update);

    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("storage", update);

    return () => {
      mql?.removeEventListener?.("change", update);
      mo.disconnect();
      window.removeEventListener("storage", update);
    };
  }, []);

  return isDark;
};

type Tx = {
  _id: string;
  userId: string;
  accountId: string; // mongo id of account
  accountDisplayId?: string; // human readable, e.g. MT/Account No
  kind: "deposit" | "withdrawal" | "trade" | string;
  method?: string;
  amount: number;
  currency?: string;
  status: "Pending" | "Approved" | "Rejected" | string;
  createdAt: string;
};

type AccountLite = {
  mongoId: string;
  accountId: string;
  type: "live" | "demo";
};

const API_BASE = "https://daimondrock-ai.com";

const TransactionHistoryPage: React.FC = () => {
  const isDark = useIsDark();

  // Sidebar avatar still needs something — keeping your stub
  const user = {
    firstName: "Hvg",
    lastName: "Thh",
    email: "Asa34@gmail.com",
  };

  // Mobile sidebar state (same behavior as ManageAccountsPage)
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Filters
  const [period, setPeriod] = useState<
    "All Periods" | "Today" | "This Week" | "This Month"
  >("All Periods");
  const [type, setType] = useState<
    "All Types" | "Deposit" | "Withdrawal" | "Trade"
  >("All Types");
  const [account, setAccount] = useState<"All Accounts" | string>(
    "All Accounts"
  );

  // Data
  const [transactions, setTransactions] = useState<Tx[]>([]);
  const [accounts, setAccounts] = useState<AccountLite[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch accounts (for dropdown) + transactions
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("userToken");
        if (!token) {
          setLoading(false);
          return;
        }
        const headers = { Authorization: `Bearer ${token}` };

        const [accRes, txRes] = await Promise.all([
          axios.get(`${API_BASE}/api/accounts/my-accounts`, { headers }),
          axios.get(`${API_BASE}/api/transactions/my`, { headers }),
        ]);

        const accs = (accRes.data?.accounts || []) as any[];
        setAccounts(
          accs.map((a) => ({
            mongoId: a.mongoId,
            accountId: a.accountId,
            type: a.type,
          }))
        );

        setTransactions((txRes.data?.transactions || []) as Tx[]);
      } catch (err) {
        console.error("Failed to load transactions:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Helpers for period filter
  const startOfToday = () => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  };
  const startOfWeek = () => {
    const d = new Date();
    const day = d.getDay(); // 0 Sun .. 6 Sat
    {
      const diff = (day + 6) % 7; // Monday as start
      d.setDate(d.getDate() - diff);
    }
    d.setHours(0, 0, 0, 0);
    return d;
  };
  const startOfMonth = () => {
    const d = new Date();
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const filtered = useMemo(() => {
    let list = [...transactions];

    // Type filter (map UI labels -> API kinds)
    if (type !== "All Types") {
      const kind =
        type === "Deposit"
          ? "deposit"
          : type === "Withdrawal"
            ? "withdrawal"
            : "trade";
      list = list.filter((t) => t.kind === kind);
    }

    // Account filter (we compare against account mongo id or display id if present)
    if (account !== "All Accounts") {
      list = list.filter(
        (t) => t.accountId === account || t.accountDisplayId === account
      );
    }

    // Period filter
    if (period !== "All Periods") {
      const cutoff =
        period === "Today"
          ? startOfToday()
          : period === "This Week"
            ? startOfWeek()
            : startOfMonth();
      list = list.filter((t) => new Date(t.createdAt) >= cutoff);
    }

    // Newest first
    list.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return list;
  }, [transactions, type, account, period]);

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-black pt-8">
      {/* Mobile Toggle (same position/styling as ManageAccounts) */}
      <button
        className="lg:hidden fixed top-14 left-4 z-50 bg-yellow-500 px-3 py-1 rounded text-black font-semibold"
        onClick={() => setSidebarOpen(true)}
      >
        Menu
      </button>

      {/* Left Sidebar (responsive slide-in) */}
      <aside
        className={`lg:ml-24 md:ml-24 fixed top-0 left-0 h-full w-64 transform bg-white dark:bg-black border-l border-r border-gray-200 dark:border-neutral-800 z-50 transition-transform lg:translate-x-0 lg:relative lg:block ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Close button (only mobile) */}
        <div className="lg:hidden flex justify-end p-3 border-b border-gray-200 dark:border-neutral-800">
          <button
            className="text-gray-600 dark:text-gray-300 text-xl"
            onClick={() => setSidebarOpen(false)}
          >
            ×
          </button>
        </div>

        <AvatarMenu isDark={isDark} user={user} variant="sidebar" />
      </aside>

      {/* Right Content */}
      <main className="flex-1 py-0 px-6">
        <div className="bg-white dark:bg-black rounded shadow px-6 py-0 w-full max-w-3xl border-gray-200 dark:border-neutral-800">
          <h2 className="dark:bg-neutral-900 text-lg font-semibold text-gray-800 dark:text-gray-100 border-b border-gray-200 dark:border-neutral-800 py-2 px-2 sm:px-4 mb-4">
            Transaction History
          </h2>

          {/* Filters Row */}
          <div className="flex flex-wrap gap-3 mb-6">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as typeof period)}
              className="border rounded px-3 py-1 text-sm bg-white text-gray-900 border-gray-300 dark:bg-black dark:border-neutral-700 dark:text-white"
            >
              <option>All Periods</option>
              <option>Today</option>
              <option>This Week</option>
              <option>This Month</option>
            </select>

            <select
              value={type}
              onChange={(e) => setType(e.target.value as typeof type)}
              className="border rounded px-3 py-1 text-sm bg-white text-gray-900 border-gray-300 dark:bg-black dark:border-neutral-700 dark:text-white"
            >
              <option>All Types</option>
              <option>Deposit</option>
              <option>Withdrawal</option>
              {/* keep Trade in UI to match your original */}
              <option>Trade</option>
            </select>

            <select
              value={account}
              onChange={(e) => setAccount(e.target.value as typeof account)}
              className="border rounded px-3 py-1 text-sm bg-white text-gray-900 border-gray-300 dark:bg-black dark:border-neutral-700 dark:text-white"
            >
              <option>All Accounts</option>
              {accounts.map((a) => (
                <option key={a.mongoId} value={a.mongoId}>
                  {a.accountId}
                </option>
              ))}
            </select>
          </div>

          {/* Content */}
          {loading ? (
            <div className="flex items-center justify-center py-12 text-gray-500 dark:text-gray-400">
              Loading…
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-gray-500 dark:text-gray-400">
              <div className="relative mb-3">
                <ArrowLeftRight className="w-16 h-16 text-yellow-500" />
                <div className="absolute -bottom-1 -right-1 bg-white dark:bg-black rounded-full p-1 shadow">
                  <Search className="w-4 h-4 text-gray-500 dark:text-gray-300" />
                </div>
              </div>

              <p className="font-medium">No Transactions</p>
              <p className="text-sm mt-1">
                Your transaction history is empty. Check your filters or make a
                transaction.
              </p>
            </div>
          ) : (
            // ✅ Horizontal scroll ONLY on small screens
            <div className="overflow-x-auto sm:overflow-visible -mx-6 sm:mx-0 mb-6">
              <table className="w-full text-xs sm:text-sm border-collapse min-w-[780px] sm:min-w-full">
                <thead>
                  <tr className="text-left text-gray-600 dark:text-gray-400 border-b border-gray-200 dark:border-neutral-800">
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2 hidden md:table-cell">Time</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2 hidden md:table-cell">Method</th>
                    <th className="px-3 py-2 hidden sm:table-cell">Account</th>
                    <th className="px-3 py-2">Amount</th>
                    <th className="px-3 py-2 hidden lg:table-cell">Status</th>
                  </tr>
                </thead>
                <tbody className="text-gray-800 dark:text-gray-200">
                  {filtered.map((t) => {
                    const d = new Date(t.createdAt);
                    const year = d.getUTCFullYear();
                    const month = String(d.getUTCMonth() + 1).padStart(2, "0");
                    const day = String(d.getUTCDate()).padStart(2, "0");
                    const hours = String(d.getUTCHours()).padStart(2, "0");
                    const minutes = String(d.getUTCMinutes()).padStart(2, "0");
                    const seconds = String(d.getUTCSeconds()).padStart(2, "0");
                    const date = `${day}/${month}/${year}`;
                    const time = `${hours}:${minutes}:${seconds} UTC`;
                    return (
                      <tr
                        key={t._id}
                        className="border-b border-gray-200 dark:border-neutral-800"
                      >
                        <td className="px-3 py-2">{date}</td>
                        <td className="px-3 py-2 hidden md:table-cell">
                          {time}
                        </td>
                        <td className="px-3 py-2 capitalize">{t.kind}</td>
                        <td className="px-3 py-2 hidden md:table-cell">
                          {t.method || "-"}
                        </td>
                        <td className="px-3 py-2 hidden sm:table-cell">
                          {t.accountDisplayId || t.accountId}
                        </td>
                        <td className="px-3 py-2">
                          {(t.currency || "USD") + " " + t.amount.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 hidden lg:table-cell">
                          {t.status}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default TransactionHistoryPage;
