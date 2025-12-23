import type React from "react";
import { useEffect, useState } from "react";
import AvatarMenu from "@/components/user/avatarmenu";
import axios from "axios";

const useIsDark = () => {
  const get = () =>
    document.documentElement.classList.contains("dark") ||
    localStorage.getItem("theme") === "dark" ||
    (!localStorage.getItem("theme") &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  const [isDark, setIsDark] = useState<boolean>(() => get());

  useEffect(() => {
    const mql = window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;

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

interface User {
  firstName: string;
  lastName: string;
  email: string;
  country?: string;
  isVerified?: boolean;
  accountType?: string;
}

const AccountDetailsPage: React.FC = () => {
  const isDark = useIsDark(); // ← use the hook
  const [activeTab, setActiveTab] = useState("personal");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem("userToken");
        if (!token) return;

        const res = await axios.get("https://daimondrock-ai.com/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.data.user) setUser(res.data.user);
      } catch (error) {
        console.error("Failed to fetch user:", error);
      }
    };

    fetchUser();
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwError("Please fill in all fields");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("New password and confirmation do not match");
      return;
    }
    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters");
      return;
    }

    try {
      setPwLoading(true);
      const token = localStorage.getItem("userToken");
      if (!token) {
        setPwError("You are not signed in");
        setPwLoading(false);
        return;
      }

      const res = await axios.post(
        "https://daimondrock-ai.com/api/auth/user/change-password",
        { currentPassword, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setPwSuccess(res.data.message || "Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Failed to change password";
      setPwError(msg);
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-black pt-8">
      <button
        className="lg:hidden fixed top-14 left-4 z-50 bg-yellow-500 px-3 py-1 rounded text-black font-semibold"
        onClick={() => setSidebarOpen(true)}
      >
        Menu
      </button>

      <aside
        className={`fixed top-0 left-0 h-full lg:ml-24 md:ml-24 w-64 transform bg-white dark:bg-black border border-gray-200 dark:border-neutral-800 z-50 transition-transform lg:translate-x-0 lg:relative lg:block ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="lg:hidden flex justify-end p-3 border-b border-gray-200 dark:border-neutral-800">
          <button
            className="text-gray-600 dark:text-gray-300 text-xl"
            onClick={() => setSidebarOpen(false)}
          >
            ×
          </button>
        </div>

        {/* pass the detected theme instead of forcing true */}
        <AvatarMenu
          isDark={isDark}
          user={user || undefined}
          variant="sidebar"
        />
      </aside>

      <main className="flex-1 py-0 px-6">
        <div className="max-w-lg w-full bg-white dark:bg-black rounded shadow px-6 py-0">
          <h2 className="dark:bg-neutral-900 text-lg font-semibold text-gray-800 dark:text-gray-100 border-b py-2 px-4 mb-6">
            Account Details
          </h2>

          <div className="flex border-b mb-6">
            <button
              onClick={() => setActiveTab("personal")}
              className={`px-4 py-2 text-sm font-medium ${
                activeTab === "personal"
                  ? "text-yellow-600 border-b-2 border-yellow-500"
                  : "text-gray-500 dark:text-gray-400"
              }`}
            >
              Personal Information
            </button>
            <button
              onClick={() => setActiveTab("password")}
              className={`ml-4 px-4 py-2 text-sm font-medium ${
                activeTab === "password"
                  ? "text-yellow-600 border-b-2 border-yellow-500"
                  : "text-gray-500 dark:text-gray-400"
              }`}
            >
              Change Password
            </button>
          </div>

          {activeTab === "personal" && user && (
            <div>
              <div className="flex items-center gap-6 mb-6">
                <div className="w-20 h-20 rounded-full bg-yellow-500 flex items-center justify-center font-bold text-black text-xl">
                  {user.firstName?.charAt(0)}
                  {user.lastName?.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-lg text-gray-800 dark:text-gray-100">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {user.email}
                  </p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400">
                    {user.accountType || "Demo"} Account
                  </p>
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-black rounded border-b border-t p-4 mb-6">
                <h3 className="font-semibold mb-3">Personal Information</h3>
                <div className="space-y-2 text-gray-700 dark:text-gray-300">
                  <p>
                    {user.firstName} {user.lastName}
                  </p>
                  <p>{user.country || "Country not set"}</p>
                  <p>{user.email}</p>
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-black rounded border-b border-t p-4">
                <h3 className="font-semibold mb-3">Account Information</h3>
                <div className="space-y-2 text-gray-700 dark:text-gray-300">
                  <p className="text-gray-400">
                    {user.isVerified ? "Verified Account" : "Unverified"}
                  </p>
                  <p className="text-yellow-600 dark:text-yellow-400">
                    {user.accountType || "Demo"} Account
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "password" && (
            <form onSubmit={handleChangePassword} className="space-y-4 pb-6">
              {pwError && (
                <div className="text-sm text-red-600 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded px-3 py-2">
                  {pwError}
                </div>
              )}
              {pwSuccess && (
                <div className="text-sm text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded px-3 py-2">
                  {pwSuccess}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full border rounded px-3 py-2 dark:bg-black dark:border-neutral-700 dark:text-white"
                  autoComplete="current-password"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full border rounded px-3 py-2 dark:bg-black dark:border-neutral-700 dark:text-white"
                  autoComplete="new-password"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  At least 8 characters recommended with a mix of letters and
                  numbers
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full border rounded px-3 py-2 dark:bg-black dark:border-neutral-700 dark:text-white"
                  autoComplete="new-password"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={pwLoading}
                className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-semibold py-2 rounded disabled:opacity-50"
              >
                {pwLoading ? "Changing..." : "Change Password"}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};

export default AccountDetailsPage;
