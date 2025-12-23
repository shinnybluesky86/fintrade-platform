import type React from "react";
import { useEffect, useState } from "react";
import { Users, Plus, Edit, Trash2, Eye } from "lucide-react";
import { useAdminHeader } from "@/components/admin/herocontext";

type VIPGroup = {
  _id: string;
  name: string;
  userCount: number;
  symbolCount: number;
};

const VIPGroups: React.FC = () => {
  const { setHero } = useAdminHeader();
  const [groups, setGroups] = useState<VIPGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setHero({
      title: "VIP Groups",
      subtitle: "Manage VIP groups and their benefits",
    });

    // Simulate API call
    setTimeout(() => {
      setGroups([
        {
          _id: "1",
          name: "Bronze VIP",
          userCount: 45,
          symbolCount: 12,
        },
        {
          _id: "2",
          name: "Silver VIP",
          userCount: 28,
          symbolCount: 18,
        },
      ]);
      setLoading(false);
    }, 500);
  }, [setHero]);

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-xl font-bold text-gray-900">
            {groups.length} Groups
          </h2>
          <button className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-md transition-colors">
            <Plus className="w-4 h-4" />
            <span>Add New Group</span>
          </button>
        </div>
      </div>

      {/* Groups Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading groups...</div>
        ) : groups.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No groups found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                    Name of Group
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                    Users
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                    Symbols
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-900 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {groups.map((group) => (
                  <tr key={group._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {group.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {group.userCount}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {group.symbolCount}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <div className="flex items-center justify-end gap-2">
                        <button className="text-blue-600 hover:text-blue-900" title="View">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button className="text-violet-600 hover:text-violet-900" title="Edit">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button className="text-red-600 hover:text-red-900" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default VIPGroups;

