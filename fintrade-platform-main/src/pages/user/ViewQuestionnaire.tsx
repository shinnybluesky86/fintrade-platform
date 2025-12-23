import type React from "react";
import { useEffect, useState } from "react";
import UserMenu from "@/components/user/avatarmenu";
import { File } from "lucide-react";
import { PiFilesDuotone } from "react-icons/pi";

/* Detect current theme */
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

const ViewQuestionnairePage: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isDark = useIsDark();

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
        {/* Close button (mobile) */}
        <div className="lg:hidden flex justify-end p-3 border-b border-gray-200 dark:border-neutral-800">
          <button
            className="text-gray-700 dark:text-gray-300 text-xl"
            onClick={() => setSidebarOpen(false)}
          >
            ×
          </button>
        </div>

        {/* Pass real theme */}
        <UserMenu isDark={isDark} variant="sidebar" />
      </aside>

      {/* Right Content */}
      <main className="flex-1 p-6 lg:px-6 lg:py-0">
        <div className="bg-white dark:bg-black rounded shadow p-6 lg:px-6 lg:py-0 w-full max-w-3xl border-gray-200 dark:border-neutral-800">
          <h2 className="bg-white dark:bg-neutral-900 text-lg font-semibold text-gray-800 dark:text-gray-100 border-b border-gray-200 dark:border-neutral-800 px-4 py-2 pb-2 mb-6 text-left">
            Compliance
          </h2>

          {/* Empty State */}
          <div className="flex flex-col items-center justify-center py-16 text-center text-gray-600 dark:text-gray-400">
            {/* Big Circle Icon with overlay */}
            <div className="relative mb-4">
              <div className="w-20 h-20 flex items-center justify-center rounded-full bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200">
                <PiFilesDuotone className="w-10 h-10" />
              </div>
              {/* Small overlay icon */}
              <div className="absolute -bottom-0 -right-0 bg-white dark:bg-black rounded-full p-1 shadow border border-gray-200 dark:border-neutral-800">
                <File className="w-4 h-4 text-black dark:text-white" />
              </div>
            </div>

            <h3 className="font-semibold text-lg mb-2 text-gray-800 dark:text-gray-100">
              Missing Regulatory Questionnaire
            </h3>
            <p className="text-sm mb-6">
              To ensure compliance, please complete the following regulatory
              questionnaire
            </p>
            <button className="bg-yellow-500 hover:bg-yellow-600 text-black font-semibold py-2 px-4 rounded">
              Complete the Questionnaire
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ViewQuestionnairePage;
