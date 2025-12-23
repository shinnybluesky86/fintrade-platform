import type React from "react";
import { useLayoutEffect, useMemo, useState } from "react";
import { useAdminHeader } from "@/components/admin/herocontext";
import KycSettings from "@/components/admin/kyc/kycsettings";
import PendingVerification from "@/components/admin/kyc/pendings";
import UnverifiedUsers from "@/components/admin/kyc/unverified";

type TabKey = "settings" | "pending" | "unverified";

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
      KYC Settings
    </button>
    <button
      className={[pill, tab === "pending" ? active : inactive].join(" ")}
      onClick={() => setTab("pending")}
    >
      Pending Verification
    </button>
    <button
      className={[pill, tab === "unverified" ? active : inactive].join(" ")}
      onClick={() => setTab("unverified")}
    >
      Unverified Users
    </button>
  </div>
);

const KycPage: React.FC = () => {
  const { setHero, resetHero } = useAdminHeader();
  const [tab, setTab] = useState<TabKey>("settings");

  const under = useMemo(() => <TabsRow tab={tab} setTab={setTab} />, [tab]);

  useLayoutEffect(() => {
    setHero({
      title: "KYC Management",
      subtitle:
        "Manage customer verification documents and compliance settings.",
      under,
    });
    return () => resetHero();
  }, [setHero, resetHero, under]);

  return (
    <div className="space-y-6">
      {tab === "settings" && <KycSettings />}
      {tab === "pending" && <PendingVerification />}
      {tab === "unverified" && <UnverifiedUsers />}
    </div>
  );
};

export default KycPage;
