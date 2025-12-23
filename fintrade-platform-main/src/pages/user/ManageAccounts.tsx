// src/pages/user/ManageAccountsPage.tsx
import type React from "react";
import { useEffect, useState } from "react";
import UserMenu from "@/components/user/avatarmenu";
import axios from "axios";

/* ---- tiny hook to detect current dark mode ---- */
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

type ApiAccount = {
  mongoId: string;
  accountId: string; // human account number/code
  type: "live" | "demo";
  currency: string;
  balance: number;
  equity: number;
  credit: number;
  verified: boolean;
};

const API_BASE = "https://daimondrock-ai.com";

const ManageAccountsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"live" | "demo">("live");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accounts, setAccounts] = useState<ApiAccount[]>([]);
  const [currentAccountId, setCurrentAccountId] = useState<string | null>(null);
  const isDark = useIsDark();

  // Fetch accounts & current selection
  useEffect(() => {
    const token = localStorage.getItem("userToken");
    if (!token) return;

    const headers = { Authorization: `Bearer ${token}` };

    (async () => {
      try {
        const [accRes, curRes] = await Promise.all([
          axios.get(`${API_BASE}/api/accounts/my-accounts`, { headers }),
          axios.get(`${API_BASE}/api/accounts/current`, { headers }),
        ]);

        if (accRes.data?.accounts) {
          setAccounts(accRes.data.accounts as ApiAccount[]);
        } else {
          setAccounts([]);
        }

        const cur = curRes.data?.account?.mongoId || null;
        setCurrentAccountId(cur);
      } catch (err) {
        console.error("Failed to load accounts:", err);
      }
    })();
  }, []);

  const filtered =
    activeTab === "live"
      ? accounts.filter((a) => a.type === "live")
      : accounts.filter((a) => a.type === "demo");

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-gray-50 dark:bg-black pt-8">
      {/* Mobile Toggle */}
      <button
        className="lg:hidden fixed top-14 left-4 z-50 bg-yellow-500 px-3 py-1 rounded text-black font-semibold"
        onClick={() => setSidebarOpen(true)}
      >
        Menu
      </button>

      {/* Sidebar */}
      <aside
        className={`lg:ml-24 md:ml-24 fixed top-0 left-0 h-full w-64 transform bg-white dark:bg-black border border-gray-200 dark:border-neutral-800 z-50 transition-transform lg:translate-x-0 lg:relative lg:block ${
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

        {/* Pass the actual theme to UserMenu */}
        <UserMenu isDark={isDark} variant="sidebar" />
      </aside>

      {/* Right Content */}
      <main className="flex-1 py-0 px-6">
        <div className="bg-white dark:bg-black rounded shadow p-6 lg:px-6 lg:py-0 border-gray-200 dark:border-neutral-800">
          <h2 className="dark:bg-neutral-900 text-lg font-semibold text-gray-800 dark:text-gray-100 border-b border-gray-200 dark:border-neutral-800 py-2 px-2 sm:px-4 mb-4">
            Manage Accounts
          </h2>

          {/* Tabs */}
          <div className="flex gap-6 border-b border-gray-200 dark:border-neutral-800 mb-4">
            <button
              onClick={() => setActiveTab("live")}
              className={`pb-2 text-sm font-medium ${
                activeTab === "live"
                  ? "border-b-2 border-yellow-500 text-yellow-600 dark:text-yellow-400"
                  : "text-gray-600 dark:text-gray-400"
              }`}
            >
              Live
            </button>
            <button
              onClick={() => setActiveTab("demo")}
              className={`pb-2 text-sm font-medium ${
                activeTab === "demo"
                  ? "border-b-2 border-yellow-500 text-yellow-600 dark:text-yellow-400"
                  : "text-gray-600 dark:text-gray-400"
              }`}
            >
              Demo
            </button>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-neutral-800 text-gray-600 dark:text-gray-400 text-xs sm:text-sm">
                  <th className="px-2 sm:px-4 py-2">Account</th>
                  <th className="px-2 sm:px-4 py-2">Platform</th>
                  <th className="px-2 sm:px-4 py-2">Leverage</th>
                  <th className="px-2 sm:px-4 py-2">Currency</th>
                  <th className="px-2 sm:px-4 py-2">Equity</th>
                  <th className="px-2 sm:px-4 py-2">Balance</th>
                  <th className="px-2 sm:px-4 py-2">Credit</th>
                  <th className="px-2 sm:px-4 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((acc) => (
                  <tr
                    key={acc.mongoId}
                    className="border-b border-gray-200 dark:border-neutral-800 text-gray-800 dark:text-gray-200"
                  >
                    <td className="px-2 sm:px-4 py-2">
                      <div className="flex items-center gap-2">
                        <span>{acc.accountId}</span>
                        {currentAccountId === acc.mongoId && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 ">
                            Current
                          </span>
                        )}
                        {acc.type === "live" && acc.verified === true && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            Verified
                          </span>
                        )}
                      </div>
                    </td>
                    {/* If you later store these on the Account, replace the placeholders. */}
                    <td className="px-2 sm:px-4 py-2">MT5</td>
                    <td className="px-2 sm:px-4 py-2">1:400</td>
                    <td className="px-2 sm:px-4 py-2">
                      {acc.currency || "USD"}
                    </td>
                    <td className="px-2 sm:px-4 py-2">
                      ${acc.equity.toFixed(2)}
                    </td>
                    <td className="px-2 sm:px-4 py-2">
                      ${acc.balance.toFixed(2)}
                    </td>
                    <td className="px-2 sm:px-4 py-2">
                      ${acc.credit.toFixed(2)}
                    </td>
                    <td className="px-2 sm:px-4 py-2">
                      <button className="text-gray-500 hover:text-yellow-600">
                        •••
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-6 text-center text-gray-500 dark:text-gray-400"
                    >
                      No accounts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ManageAccountsPage;
