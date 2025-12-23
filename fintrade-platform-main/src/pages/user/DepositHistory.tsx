import type React from "react";
import { useState, useEffect, Fragment } from "react";
import UserMenu from "@/components/user/avatarmenu";
import axios from "axios";
import { Listbox, Transition } from "@headlessui/react";
import { Check, ChevronsUpDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const API_BASE = "https://daimondrock-ai.com";

/* Theme detection hook */
const useIsDark = () => {
  const get = () =>
    document.documentElement.classList.contains("dark") ||
    localStorage.getItem("theme") === "dark" ||
    (!localStorage.getItem("theme") &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches);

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

type Account = {
  mongoId: string;
  accountId: string;
  type: "demo" | "live";
  currency: "USD" | "EUR";
  balance: number;
  equity: number;
  /** may come from backend; used for gating deposits */
  verified?: boolean;
};

const gateways = ["Bank Wire", "BTC", "USDT", "ETH"];

const DepositPage: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"request" | "history">("request");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [amount, setAmount] = useState<number>(0);
  const [gateway, setGateway] = useState<string>("");
  const [type, setType] = useState<string>("Balance");
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const isDark = useIsDark();
  const { toast } = useToast();

  // Fetch accounts + current account
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("userToken");
        if (!token) return;
        const res = await axios.get(`${API_BASE}/api/accounts/my-accounts`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const list: Account[] = (res.data.accounts ?? []).map((a: any) => ({
          mongoId: a.mongoId,
          accountId: a.accountId,
          type: a.type,
          currency: a.currency,
          balance: a.balance,
          equity: a.equity,
          verified: a.verified,
        }));
        setAccounts(list);

        // Query server current account first
        try {
          const { data } = await axios.get(`${API_BASE}/api/accounts/current`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (data?.account) {
            const found =
              list.find(
                (acc) =>
                  acc.mongoId === data.account.mongoId ||
                  acc.accountId === data.account.accountId
              ) || null;
            if (found) {
              setSelectedAccount(found);
              // keep localStorage in sync for other tabs/pages
              localStorage.setItem("currentAccountMongoId", found.mongoId);
              localStorage.setItem("currentAccountId", found.accountId);
              return;
            }
          }
        } catch {
          // fall through to localStorage/defaults
        }

        // Fallbacks: localStorage or first account
        const lsId = localStorage.getItem("currentAccountId");
        const preferred =
          (lsId && list.find((acc) => acc.accountId === lsId)) || null;
        setSelectedAccount(preferred || list[0] || null);
      } catch (err) {
        console.error("Error fetching accounts", err);
      }
    })();
  }, []);

  // React to navbar account switch via localStorage event
  useEffect(() => {
    const onStorage = () => {
      const id = localStorage.getItem("currentAccountId");
      if (!id) return;
      setSelectedAccount((prev) => {
        if (prev?.accountId === id) return prev;
        const match = accounts.find((a) => a.accountId === id) || null;
        return match || prev;
      });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [accounts]);

  // Fetch deposit history
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("userToken");
        if (!token) return;
        const res = await axios.get(
          `${API_BASE}/api/transactions/my?kind=deposit`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setHistory(res.data.transactions ?? []);
      } catch (err) {
        console.error("Error fetching history", err);
      }
    })();
  }, [submitting]); // refresh history after submitting

  // Banner message when current/selected account is not eligible
  const blockMsg = !selectedAccount
    ? null
    : selectedAccount.type === "demo"
      ? "Demo accounts cannot deposit. Please switch to a live verified account."
      : selectedAccount.verified === false
        ? "Verify your live account first to be able to deposit."
        : null;

  const handleDeposit = async () => {
    if (!selectedAccount)
      return toast({
        title: "Select an account first",
        variant: "destructive",
      });

    // Enforce rules with the same toast UI
    if (selectedAccount.type === "demo") {
      return toast({
        title: "Demo account",
        description:
          "Demo accounts cannot deposit. Please switch to a live verified account.",
        variant: "destructive",
      });
    }
    if (selectedAccount.verified === false) {
      return toast({
        title: "Verification required",
        description: "Verify your live account first to be able to deposit.",
        variant: "destructive",
      });
    }

    if (!gateway)
      return toast({
        title: "Select a payment gateway",
        variant: "destructive",
      });
    if (amount <= 0)
      return toast({
        title: "Enter a valid amount",
        variant: "destructive",
      });

    try {
      setSubmitting(true);
      const token = localStorage.getItem("userToken")!;
      await axios.post(
        `${API_BASE}/api/transactions/deposit`,
        {
          accountId: selectedAccount.mongoId,
          amount,
          method: gateway,
          type,
          currency: selectedAccount.currency || "USD",
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast({
        title: "Deposit Request Sent",
        description: `Deposit of $${amount} via ${gateway} is pending approval.`,
      });
      setAmount(0);
      setGateway("");
      setType("Balance");
      setActiveTab("history"); // ✅ switch to history tab
    } catch (err: any) {
      toast({
        title: "Deposit Failed",
        description: err?.response?.data?.message || "Unable to send deposit",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-black pt-8">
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
        <div className="lg:hidden flex justify-end p-3 border-b">
          <button onClick={() => setSidebarOpen(false)}>×</button>
        </div>
        <UserMenu isDark={isDark} variant="sidebar" />
      </aside>

      {/* Right Content */}
      <main className="flex-1 p-6 lg:px-6 lg:py-0">
        <div className="bg-white dark:bg-black rounded shadow p-6 w-full max-w-lg">
          <h2 className="bg-white dark:bg-neutral-900 text-lg font-semibold text-gray-800 dark:text-gray-100 border-b px-4 py-2 mb-4">
            Deposit
          </h2>

          {/* Tabs */}
          <div className="flex gap-6 border-b border-gray-200 dark:border-neutral-800 mb-6">
            <button
              onClick={() => setActiveTab("request")}
              className={`pb-2 text-sm font-medium ${
                activeTab === "request"
                  ? "border-b-2 border-yellow-500 text-yellow-600 dark:text-yellow-400"
                  : "text-gray-700 dark:text-gray-400"
              }`}
            >
              Deposit Request
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`pb-2 text-sm font-medium ${
                activeTab === "history"
                  ? "border-b-2 border-yellow-500 text-yellow-600 dark:text-yellow-400"
                  : "text-gray-700 dark:text-gray-400"
              }`}
            >
              Deposit History
            </button>
          </div>

          {/* Request form */}
          {activeTab === "request" && (
            <div className="space-y-6">
              {/* Banner if blocked (UI unchanged otherwise) */}
              {blockMsg && (
                <div className="p-3 rounded-md text-sm bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-200 dark:border-amber-900/40">
                  {blockMsg}
                </div>
              )}

              {/* Account select */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Choose an account *
                </label>
                <Listbox value={selectedAccount} onChange={setSelectedAccount}>
                  <div className="relative">
                    <Listbox.Button className="w-full flex justify-between items-center border border-gray-300 dark:border-neutral-700 rounded px-3 py-2 bg-white dark:bg-black">
                      <span>
                        {selectedAccount
                          ? `#${selectedAccount.accountId} Balance: $${selectedAccount.balance.toFixed(
                              2
                            )}`
                          : "Select an account..."}
                      </span>
                      <ChevronsUpDown className="w-4 h-4 text-gray-400" />
                    </Listbox.Button>
                    <Transition
                      as={Fragment}
                      leave="transition ease-in duration-100"
                      leaveFrom="opacity-100"
                      leaveTo="opacity-0"
                    >
                      <Listbox.Options className="absolute mt-1 w-full bg-white dark:bg-black border rounded shadow-lg z-10">
                        {accounts.map((acc) => (
                          <Listbox.Option
                            key={acc.mongoId}
                            value={acc}
                            className={({ active }) =>
                              `cursor-pointer px-4 py-2 text-sm ${
                                active
                                  ? "bg-yellow-500 text-black"
                                  : "text-gray-800 dark:text-gray-300"
                              }`
                            }
                          >
                            {({ selected }) => (
                              <span className="flex justify-between w-full">
                                {`#${acc.accountId} Balance: $${acc.balance.toFixed(
                                  2
                                )}`}
                                {selected && (
                                  <Check className="w-4 h-4 text-yellow-500" />
                                )}
                              </span>
                            )}
                          </Listbox.Option>
                        ))}
                      </Listbox.Options>
                    </Transition>
                  </div>
                </Listbox>
              </div>

              {/* Amount */}
              <div>
                <label className="block text-sm font-medium mb-2">Amount</label>
                <div className="flex border rounded overflow-hidden border-gray-300 dark:border-neutral-700">
                  <input
                    type="number"
                    min={0}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="flex-1 px-3 py-2 bg-transparent outline-none text-gray-900 dark:text-white"
                  />
                  <span className="px-4 py-2 bg-gray-100 dark:bg-neutral-800 text-sm font-semibold">
                    USD
                  </span>
                </div>
              </div>

              {/* Gateway */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Gateway
                </label>
                <Listbox value={gateway} onChange={setGateway}>
                  <div className="relative">
                    <Listbox.Button className="w-full border rounded px-3 py-2 flex justify-between items-center">
                      {gateway || "Select Payment Gateway"}
                      <ChevronsUpDown className="w-4 h-4 opacity-50" />
                    </Listbox.Button>
                    <Transition
                      as={Fragment}
                      leave="transition ease-in duration-100"
                      leaveFrom="opacity-100"
                      leaveTo="opacity-0"
                    >
                      <Listbox.Options className="absolute mt-1 w-full border rounded bg-white dark:bg-black shadow-lg z-10">
                        {gateways.map((g) => (
                          <Listbox.Option
                            key={g}
                            value={g}
                            className={({ active }) =>
                              `cursor-pointer px-4 py-2 ${
                                active ? "bg-yellow-500 text-black" : ""
                              }`
                            }
                          >
                            {({ selected }) => (
                              <span className="flex justify-between w-full">
                                {g}
                                {selected && (
                                  <Check className="w-4 h-4 text-yellow-500" />
                                )}
                              </span>
                            )}
                          </Listbox.Option>
                        ))}
                      </Listbox.Options>
                    </Transition>
                  </div>
                </Listbox>
              </div>

              {/* Type */}
              <div>
                <label className="block text-sm font-medium mb-2">Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full border rounded px-3 py-2 border-gray-300 dark:border-neutral-700 bg-white dark:bg-black"
                >
                  <option value="Balance">Balance</option>
                </select>
              </div>

              <button
                disabled={submitting}
                onClick={handleDeposit}
                className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-semibold py-2 rounded disabled:opacity-70"
              >
                {submitting ? "Submitting..." : "Submit"}
              </button>
            </div>
          )}

          {/* History */}
          {activeTab === "history" && (
            <div className="text-sm text-gray-700 dark:text-gray-300">
              {history.length === 0 ? (
                <div className="text-center py-12">No deposit history yet.</div>
              ) : (
                <ul className="divide-y divide-gray-200 dark:divide-neutral-800">
                  {history.map((t: any) => (
                    <li
                      key={t._id}
                      className="py-3 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-medium">
                          #{t.accountDisplayId} — {t.method}
                        </div>
                        <div className="text-xs text-gray-500">
                          {(() => {
                            const d = new Date(t.createdAt);
                            const year = d.getUTCFullYear();
                            const month = String(d.getUTCMonth() + 1).padStart(2, "0");
                            const day = String(d.getUTCDate()).padStart(2, "0");
                            const hours = String(d.getUTCHours()).padStart(2, "0");
                            const minutes = String(d.getUTCMinutes()).padStart(2, "0");
                            const seconds = String(d.getUTCSeconds()).padStart(2, "0");
                            return `${day}/${month}/${year} ${hours}:${minutes}:${seconds} UTC`;
                          })()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div>${t.amount.toFixed?.(2) ?? t.amount}</div>
                        <div className="text-xs">{t.status}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default DepositPage;
