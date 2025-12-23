import type React from "react";
import { useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
} from "lucide-react";
import axios from "axios";

type Txn = {
  _id: string;
  accountDisplayId: string;
  method: string;
  createdAt: string;
  amount: number;
  kind: "deposit" | "withdrawal";
  status: "Pending" | "Approved" | "Rejected";
};

const API_BASE = import.meta.env.VITE_ADMIN_API_BASE || "https://admin.daimondrock-ai.com";

const Amount: React.FC<{ value: number }> = ({ value }) => {
  const isPos = value >= 0;
  const formatted = (isPos ? "+$" : "-$") + Math.abs(value).toLocaleString();
  return (
    <span className={isPos ? "text-emerald-600" : "text-rose-600"}>
      {formatted}
    </span>
  );
};

const TxnIcon: React.FC<{ type: "deposit" | "withdrawal" }> = ({ type }) => (
  <span
    className={[
      "inline-flex h-8 w-8 items-center justify-center rounded-md",
      type === "deposit"
        ? "bg-emerald-50 text-emerald-600"
        : "bg-rose-50 text-rose-600",
    ].join(" ")}
  >
    {type === "deposit" ? (
      <ArrowUpRight className="h-4 w-4" />
    ) : (
      <ArrowDownRight className="h-4 w-4" />
    )}
  </span>
);

const TransactionWelcomeSection: React.FC = () => {
  const [txns, setTxns] = useState<Txn[]>([]);
  const [loading, setLoading] = useState(false);

  const adminName =
    localStorage.getItem("adminName") ||
    localStorage.getItem("userName") ||
    "Mark Johnson";

  useEffect(() => {
    const fetchTxns = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("adminToken");
        const res = await axios.get(`${API_BASE}/api/finance/transactions`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const approved = (res.data.transactions || []).filter(
          (t: Txn) => t.status === "Approved"
        );

        setTxns(approved);
      } catch (err) {
        console.error("Error fetching transactions", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTxns();
  }, []);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 py-6">
      {/* Transaction Log (left, spans 2) */}
      <div className="lg:col-span-2 bg-white rounded-xl shadow-lg border border-gray-100">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900">
            Transaction Log
          </h3>
          <button className="text-xs text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1">
            View All <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="p-5 text-sm text-gray-500">Loading...</div>
        ) : txns.length === 0 ? (
          <div className="p-5 text-sm text-gray-500">
            No approved transactions available
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {txns.slice(0, 5).map((t) => (
              <li key={t._id} className="px-5 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <TxnIcon type={t.kind} />
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {t.kind === "deposit"
                          ? `Deposit via ${t.method}`
                          : `Withdrawal via ${t.method}`}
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
                  </div>
                  <div className="text-sm font-semibold">
                    <Amount
                      value={t.kind === "deposit" ? t.amount : -t.amount}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Welcome Back (right) */}
      <div className="rounded-xl shadow-lg overflow-hidden">
        <div
          className="h-full w-full p-6 text-white"
          style={{
            background:
              "linear-gradient(135deg, #6B7CFF 0%, #5B4BFF 45%, #4E2FFF 100%)",
          }}
        >
          <p className="text-xs/5 text-white/80 mb-1">Welcome back,</p>
          <h3 className="text-2xl font-semibold mb-2">{adminName}</h3>
          <p className="text-sm text-white/85 mb-6 pr-2">
            Glad to see you again! Your dashboard is all set and ready to go.
          </p>

          <button className="inline-flex items-center gap-2 bg-white text-gray-900 rounded-md px-4 py-2 text-sm font-medium shadow-sm hover:shadow transition">
            Quick Start Guide <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default TransactionWelcomeSection;
