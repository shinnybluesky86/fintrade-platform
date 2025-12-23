import type React from "react";
import { useEffect, useState } from "react";
import UserMenu from "@/components/user/avatarmenu";
import { Apple, Smartphone } from "lucide-react";
import MobileAppImage from "@/assets/images/mobile-app8.png";

/* --- tiny hook to detect dark mode (same as before) --- */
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

const GetMobileAppPage: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isDark = useIsDark(); // ← detect theme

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
        {/* pass dynamic theme here */}
        <UserMenu isDark={isDark} user={user} variant="sidebar" />
      </aside>

      {/* Right Content */}
      <main className="flex-1 p-6 lg:px-6 lg:py-0 flex flex-col lg:flex-row gap-6 items-start">
        {/* Main Section */}
        <div className="flex-1 bg-white dark:bg-black rounded shadow p-6 lg:px-6 lg:py-0">
          <h2 className="dark:bg-neutral-900 text-lg font-semibold text-gray-800 dark:text-gray-100 border-b py-2 px-4 pb-2 mb-6 text-left">
            Get mobile app
          </h2>

          <p className="mb-6 text-sm text-gray-600 dark:text-gray-400">
            Choose your device type (Android or iOS)
          </p>

          {/* Download Buttons */}
          <div className="flex gap-4 mb-8">
            <a
              href="https://play.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-3 text-black border dark:bg-black dark:text-white rounded hover:opacity-90"
            >
              <Smartphone className="w-5 h-5 text-green-400" />
              <span>Download on the Google Play</span>
            </a>
            <a
              href="https://apps.apple.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-3 text-black border dark:bg-black dark:text-white rounded hover:opacity-90"
            >
              <Apple className="w-5 h-5" />
              <span>Download on the App Store</span>
            </a>
          </div>

          {/* Phone Preview */}
          <div className="flex flex-col items-center">
            <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-3">
              FinTrade mobile app
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
              Start using it today, and make your trades easier
            </p>
            <img
              src={MobileAppImage}
              alt="Mobile app preview"
              className="max-w-xs rounded-lg shadow-lg"
            />
          </div>
        </div>

        {/* Right Info Box */}
        <div className="w-full lg:w-72 bg-white dark:bg-neutral-900 rounded shadow p-6 self-start border border-gray-200 dark:border-neutral-800">
          <h3 className="text-md font-semibold text-gray-800 dark:text-gray-100 mb-3">
            Why Use Mobile Trading?
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Using a mobile trading application enhances traders’ flexibility,
            efficiency, and responsiveness, making it an indispensable tool for
            modern investors. However, it is crucial to choose a reputable and
            secure app from a reliable provider to fully reap these advantages.
          </p>
        </div>
      </main>
    </div>
  );
};

export default GetMobileAppPage;
