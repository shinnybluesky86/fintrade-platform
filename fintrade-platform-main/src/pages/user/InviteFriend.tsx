import type React from "react";
import { useEffect, useState } from "react";
import UserMenu from "@/components/user/avatarmenu";

/* --- tiny hook to detect dark mode --- */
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

const InviteFriendPage: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"signedUp" | "qualified">(
    "signedUp"
  );

  const isDark = useIsDark();

  const user = {
    firstName: "Hvg",
    lastName: "Thh",
    email: "Asa34@gmail.com",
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
            className="text-gray-600 dark:text-gray-300 text-xl"
            onClick={() => setSidebarOpen(false)}
          >
            ×
          </button>
        </div>
        <UserMenu isDark={isDark} user={user} variant="sidebar" />
      </aside>

      {/* Right Content */}
      <main className="flex-1 p-6 lg:px-6 lg:py-0">
        <div className="bg-white dark:bg-black rounded shadow p-6 lg:px-6 lg:py-0 w-full max-w-3xl border-gray-200 dark:border-neutral-800">
          <h2 className="dark:bg-neutral-900 text-lg font-semibold text-gray-800 dark:text-gray-100 border-b border-gray-200 dark:border-neutral-800 px-4 py-2 pb-2 mb-6 text-left">
            Invite a Friend
          </h2>

          {/* Referral Activity */}
          <div className="text-gray-600 dark:text-gray-300">
            <h3 className="font-semibold mb-4">Your Referral Activity</h3>

            {/* Tabs */}
            <div className="flex gap-6 border-b border-gray-200 dark:border-neutral-800 mb-6">
              <button
                onClick={() => setActiveTab("signedUp")}
                className={`pb-2 text-sm font-medium ${
                  activeTab === "signedUp"
                    ? "border-b-2 border-yellow-500 text-yellow-600 dark:text-yellow-400"
                    : "text-gray-600 dark:text-gray-400"
                }`}
              >
                Signed Up (0)
              </button>
              <button
                onClick={() => setActiveTab("qualified")}
                className={`pb-2 text-sm font-medium ${
                  activeTab === "qualified"
                    ? "border-b-2 border-yellow-500 text-yellow-600 dark:text-yellow-400"
                    : "text-gray-600 dark:text-gray-400"
                }`}
              >
                Qualified (0)
              </button>
            </div>

            {/* Tab Content */}
            {activeTab === "signedUp" && (
              <div className="flex flex-col items-center justify-center py-12 text-center text-gray-500 dark:text-gray-400">
                <div className="relative mb-3">
                  <div className="w-20 h-20 rounded-full bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center text-4xl">
                    👥
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-white dark:bg-black rounded-full p-1 shadow border border-gray-200 dark:border-neutral-800">
                    <span className="text-gray-600 dark:text-gray-300">🔍</span>
                  </div>
                </div>
                <p className="font-medium">No sign-up</p>
                <p className="text-sm mt-1">
                  There are no sign ups yet, invite your friends and get started
                </p>
                <button
                  onClick={() => setModalOpen(true)}
                  className="mt-6 bg-yellow-500 hover:bg-yellow-600 text-black font-semibold px-4 py-2 rounded flex items-center gap-2"
                >
                  ➕ Invite friends
                </button>
              </div>
            )}

            {activeTab === "qualified" && (
              <div className="flex flex-col items-center justify-center py-12 text-center text-gray-500 dark:text-gray-400">
                <div className="w-20 h-20 rounded-full bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center text-4xl mb-3">
                  🏆
                </div>
                <p className="font-medium">No qualified referrals</p>
                <p className="text-sm mt-1">
                  Invite friends and once they meet the criteria, they’ll appear
                  here as qualified.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Invite Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center"
          onClick={() => setModalOpen(false)}
          aria-modal="true"
          role="dialog"
        >
          <div
            className="bg-white dark:bg-black rounded-lg shadow-2xl w-[90%] max-w-md p-6 relative border border-gray-200 dark:border-neutral-800"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close */}
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-2 right-2 text-gray-600 dark:text-gray-300 text-xl"
            >
              ×
            </button>

            <h3 className="text-lg font-semibold mb-4">
              Share link with your friends
            </h3>
            <p className="text-sm mb-3 text-gray-600 dark:text-gray-400">
              Share your invite link
            </p>

            {/* Invite Link Box */}
            <div className="flex items-center border border-gray-200 dark:border-neutral-700 rounded overflow-hidden mb-4 shadow-sm">
              <input
                type="text"
                value="https://yourapp.com/register?ref=12345"
                readOnly
                className="flex-1 px-3 py-2 text-sm bg-transparent outline-none text-gray-900 dark:text-white"
              />
              <button
                onClick={() =>
                  navigator.clipboard.writeText(
                    "https://yourapp.com/register?ref=12345"
                  )
                }
                className="bg-yellow-500 px-3 py-2 text-sm font-semibold text-black"
              >
                Copy
              </button>
            </div>

            {/* Social Buttons */}
            <div className="flex gap-3">
              <button className="flex-1 bg-gray-100 dark:bg-neutral-800 py-2 rounded font-medium shadow-sm text-gray-800 dark:text-gray-200">
                Facebook
              </button>
              <button className="flex-1 bg-gray-100 dark:bg-neutral-800 py-2 rounded font-medium shadow-sm text-gray-800 dark:text-gray-200">
                Twitter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InviteFriendPage;
