import MiddleCards from "@/components/user/dashboardmid";
import RightSidebar from "@/components/user/dashboardright";

export default function Dashboard() {
  return (
    <div className="p-1 overflow-x-hidden">
      <div className="grid gap-4 xl:grid-cols-3 xl:[&>*:first-child]:col-span-2 items-start">
        {/* Middle Cards */}
        <MiddleCards />

        {/* Right Sidebar */}
        <RightSidebar />
      </div>
    </div>
  );
}
