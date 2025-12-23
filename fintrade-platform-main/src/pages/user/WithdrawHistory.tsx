import type React from "react";
import { useState, useEffect, Fragment } from "react";
import UserMenu from "@/components/user/avatarmenu";
import axios from "axios";
import { useToast } from "@/hooks/use-toast";
import { Listbox, Transition } from "@headlessui/react";
import { Check, ChevronsUpDown } from "lucide-react";

const API_BASE = "https://daimondrock-ai.com";

/** Detect current theme (sync) */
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
  mongoId: string; // Account._id
  accountId: string; // 7-digit display id
  type: "demo" | "live";
  currency: "USD" | "EUR";
  balance: number;
  equity: number;
  /** may come from backend; used for gating withdrawals */
  verified?: boolean;
};

const WithdrawPage: React.FC = () => {
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"request" | "history">("request");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [amount, setAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const isDark = useIsDark();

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
              localStorage.setItem("currentAccountMongoId", found.mongoId);
              localStorage.setItem("currentAccountId", found.accountId);
              return;
            }
          }
        } catch {
          // fall back to localStorage/defaults
        }

        const lsId = localStorage.getItem("currentAccountId");
        const preferred =
          (lsId &&
            list.find(
              (acc) => acc.accountId === lsId || acc.mongoId === lsId
            )) ||
          null;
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

  // Fetch my withdrawal history
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("userToken");
        if (!token) return;
        const res = await axios.get(
          `${API_BASE}/api/transactions/my?kind=withdrawal`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setHistory(res.data.transactions ?? []);
      } catch (err) {
        console.error("Error fetching history", err);
      }
    })();
  }, [submitting]);

  // Banner message when current/selected account is not eligible
  const blockMsg = !selectedAccount
    ? null
    : selectedAccount.type === "demo"
      ? "Demo accounts cannot withdraw. Please switch to a live verified account."
      : selectedAccount.verified === false
        ? "Verify your live account first to be able to withdraw."
        : null;

  const handleWithdraw = async () => {
    if (!selectedAccount) {
      toast({
        title: "No account selected",
        description: "Please choose an account to withdraw from.",
        variant: "destructive",
      });
      return;
    }

    // Enforce rules with the same toast UI
    if (selectedAccount.type === "demo") {
      toast({
        title: "Demo account",
        description:
          "Demo accounts cannot withdraw. Please switch to a live verified account.",
        variant: "destructive",
      });
      return;
    }
    if (selectedAccount.verified === false) {
      toast({
        title: "Verification required",
        description: "Verify your live account first to be able to withdraw.",
        variant: "destructive",
      });
      return;
    }

    if (!paymentMethod) {
      toast({
        title: "Payment method required",
        description: "Please select your preferred payment method.",
        variant: "destructive",
      });
      return;
    }

    if (amount <= 0) {
      toast({
        title: "Invalid amount",
        description: "Enter a valid withdrawal amount greater than 0.",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);
      const token = localStorage.getItem("userToken")!;
      await axios.post(
        `${API_BASE}/api/transactions/withdraw`,
        {
          accountId: selectedAccount.mongoId,
          amount,
          method: paymentMethod,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast({
        title: "Withdrawal request submitted!",
        description: `Your withdrawal request of $${amount.toFixed(
          2
        )} has been submitted successfully.`,
      });

      setAmount(0);
      setPaymentMethod("");
      setActiveTab("history");
    } catch (err: any) {
      toast({
        title: "Submission failed!",
        description:
          err?.response?.data?.message ||
          "Could not submit withdrawal request.",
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
        <div className="lg:hidden flex justify-end p-3 border-b border-gray-200 dark:border-neutral-800">
          <button
            className="text-gray-700 dark:text-gray-300 text-xl"
            onClick={() => setSidebarOpen(false)}
          >
            ×
          </button>
        </div>
        <UserMenu isDark={isDark} variant="sidebar" />
      </aside>

      {/* Right Content */}
      <main className="flex-1 p-6 lg:px-6 lg:py-0">
        <div className="bg-white dark:bg-black rounded shadow p-6 lg:px-6 lg:py-0 w-full max-w-lg border-gray-200 dark:border-neutral-800">
          <h2 className="bg-white dark:bg-neutral-900 text-lg font-semibold text-gray-800 dark:text-gray-100 border-b border-gray-200 dark:border-neutral-800 px-4 py-2 mb-4">
            Withdraw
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
              Withdraw Request
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`pb-2 text-sm font-medium ${
                activeTab === "history"
                  ? "border-b-2 border-yellow-500 text-yellow-600 dark:text-yellow-400"
                  : "text-gray-700 dark:text-gray-400"
              }`}
            >
              Withdraw History
            </button>
          </div>

          {/* Request */}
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
                <label className="block text-sm font-medium mb-2 text-gray-800 dark:text-gray-200">
                  Choose an account to withdraw from *
                </label>
                <Listbox value={selectedAccount} onChange={setSelectedAccount}>
                  <div className="relative">
                    <Listbox.Button className="w-full flex justify-between items-center border border-gray-300 dark:border-neutral-700 rounded px-3 py-2 bg-white dark:bg-black text-gray-800 dark:text-neutral-400">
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
                      <Listbox.Options className="absolute mt-1 w-full bg-white dark:bg-black border border-gray-200 dark:border-neutral-700 rounded shadow-lg z-10">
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
                              <span className="flex justify-between items-center w-full">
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
                <label className="block text-sm font-medium mb-2 text-gray-800 dark:text-gray-200">
                  Amount To Withdraw
                </label>
                <div className="flex items-center border border-gray-300 dark:border-neutral-700 rounded px-3 py-2 bg-white dark:bg-black">
                  <button
                    onClick={() => setAmount((a) => Math.max(0, a - 10))}
                    className="px-2 text-lg font-bold"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={0}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="flex-1 text-center bg-transparent outline-none text-gray-900 dark:text-white"
                  />
                  <button
                    onClick={() => setAmount((a) => a + 10)}
                    className="px-2 text-lg font-bold"
                  >
                    +
                  </button>
                </div>
                <p className="text-xs mt-1 text-emerald-600 dark:text-emerald-400">
                  Available to Withdraw: $
                  {selectedAccount?.balance.toFixed(2) || "0.00"}
                </p>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-800 dark:text-gray-200">
                  Preferred payment method for withdraw *
                </label>
                <Listbox value={paymentMethod} onChange={setPaymentMethod}>
                  <div className="relative">
                    <Listbox.Button className="w-full flex justify-between items-center border border-gray-300 dark:border-neutral-700 rounded px-3 py-2 bg-white dark:bg-black text-gray-800 dark:text-neutral-400">
                      <span>{paymentMethod || "Please Select..."}</span>
                      <ChevronsUpDown className="w-4 h-4 text-gray-400" />
                    </Listbox.Button>
                    <Transition
                      as={Fragment}
                      leave="transition ease-in duration-100"
                      leaveFrom="opacity-100"
                      leaveTo="opacity-0"
                    >
                      <Listbox.Options className="absolute mt-1 w-full bg-white dark:bg-black border border-gray-200 dark:border-neutral-700 rounded shadow-lg z-10">
                        {["Bank Transfer", "Crypto Wallet", "PayPal"].map(
                          (method) => (
                            <Listbox.Option
                              key={method}
                              value={method}
                              className={({ active }) =>
                                `cursor-pointer px-4 py-2 text-sm ${
                                  active
                                    ? "bg-yellow-500 text-black"
                                    : "text-gray-800 dark:text-gray-300"
                                }`
                              }
                            >
                              {({ selected }) => (
                                <span className="flex justify-between items-center w-full">
                                  {method}
                                  {selected && (
                                    <Check className="w-4 h-4 text-yellow-500" />
                                  )}
                                </span>
                              )}
                            </Listbox.Option>
                          )
                        )}
                      </Listbox.Options>
                    </Transition>
                  </div>
                </Listbox>
              </div>

              <button
                disabled={submitting}
                onClick={handleWithdraw}
                className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-semibold py-2 rounded disabled:opacity-70"
              >
                {submitting ? "Submitting..." : "Withdraw Funds"}
              </button>
            </div>
          )}

          {/* History */}
          {activeTab === "history" && (
            <div className="text-sm text-gray-700 dark:text-gray-300">
              {history.length === 0 ? (
                <div className="text-center py-12">
                  No withdrawal history yet.
                </div>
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

export default WithdrawPage;
