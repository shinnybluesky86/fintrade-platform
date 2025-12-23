import type React from "react";
import { useLayoutEffect, useMemo, useState } from "react";
import { useAdminHeader } from "@/components/admin/herocontext";
import PermissionSettings from "@/components/admin/permissions/permissionsettings";
import PermissionFilters from "@/components/admin/permissions/permissionfilters";
import GroupList from "@/components/admin/permissions/grouplist";

type TabKey = "settings" | "filters" | "groups";

const pill =
  "px-4 py-1.5 rounded-md text-sm font-medium transition border border-white/10";
const active = "bg-white text-gray-900 shadow";
const inactive =
  "text-white/90 hover:bg-white/10 hover:text-white backdrop-blur";

const TabsRow: React.FC<{
  tab: TabKey;
  setTab: (t: TabKey) => void;
}> = ({ tab, setTab }) => (
  <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md p-1.5 rounded-lg">
    <button
      className={[pill, tab === "settings" ? active : inactive].join(" ")}
      onClick={() => setTab("settings")}
    >
      Data Permission
    </button>
    <button
      className={[pill, tab === "filters" ? active : inactive].join(" ")}
      onClick={() => setTab("filters")}
    >
      Permission Filter
    </button>
    <button
      className={[pill, tab === "groups" ? active : inactive].join(" ")}
      onClick={() => setTab("groups")}
    >
      Group List
    </button>
  </div>
);

const PermissionsPage: React.FC = () => {
  const { setHero, resetHero } = useAdminHeader();
  const [tab, setTab] = useState<TabKey>("settings");

  const under = useMemo(() => <TabsRow tab={tab} setTab={setTab} />, [tab]);

  useLayoutEffect(() => {
    setHero({
      title: "Permission Management",
      subtitle: "Configure role-based access control for system features.",
      under,
    });
    return () => resetHero();
  }, [setHero, resetHero, under]);

  return (
    <div className="space-y-6">
      {tab === "settings" && <PermissionSettings />}
      {tab === "filters" && <PermissionFilters />}
      {tab === "groups" && <GroupList />}
    </div>
  );
};

export default PermissionsPage;
