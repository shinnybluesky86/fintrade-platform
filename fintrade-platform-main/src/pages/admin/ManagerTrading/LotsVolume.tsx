import type React from "react";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useAdminHeader } from "@/components/admin/herocontext";

type LotVolume = {
  _id: string;
  lotVolume: number;
  lotValue: number;
  selected: boolean;
};

const LotsVolume: React.FC = () => {
  const { setHero } = useAdminHeader();
  const [lotVolumes, setLotVolumes] = useState<LotVolume[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setHero({
      title: "Lots Volume",
      subtitle: "Configure lot volumes and values",
    });

    // Simulate API call
    setTimeout(() => {
      setLotVolumes([
        {
          _id: "1",
          lotVolume: 1.0,
          lotValue: 1.0,
          selected: false,
        },
        {
          _id: "2",
          lotVolume: 2.0,
          lotValue: 20.0,
          selected: false,
        },
        {
          _id: "3",
          lotVolume: 3.0,
          lotValue: 30.0,
          selected: false,
        },
        {
          _id: "4",
          lotVolume: 0.01,
          lotValue: 0.1,
          selected: true,
        },
        {
          _id: "5",
          lotVolume: 4.0,
          lotValue: 40.0,
          selected: false,
        },
        {
          _id: "6",
          lotVolume: 5.0,
          lotValue: 50.0,
          selected: false,
        },
      ]);
      setLoading(false);
    }, 500);
  }, [setHero]);

  const handleVolumeChange = (id: string, value: string) => {
    const numValue = Number.parseFloat(value) || 0;
    setLotVolumes(
      lotVolumes.map((lot) =>
        lot._id === id ? { ...lot, lotVolume: numValue } : lot
      )
    );
  };

  const handleValueChange = (id: string, value: string) => {
    const numValue = Number.parseFloat(value) || 0;
    setLotVolumes(
      lotVolumes.map((lot) =>
        lot._id === id ? { ...lot, lotValue: numValue } : lot
      )
    );
  };

  const handleSelect = (id: string) => {
    setLotVolumes(
      lotVolumes.map((lot) => ({
        ...lot,
        selected: lot._id === id,
      }))
    );
  };

  const handleRemove = (id: string) => {
    setLotVolumes(lotVolumes.filter((lot) => lot._id !== id));
  };

  const handleAddNew = () => {
    const newLot: LotVolume = {
      _id: Date.now().toString(),
      lotVolume: 0.0,
      lotValue: 0.0,
      selected: false,
    };
    setLotVolumes([...lotVolumes, newLot]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h1 className="text-2xl font-bold text-gray-900">Lot Volume Management</h1>
      </div>

      {/* Lot Volume Rows */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading lot volumes...</div>
        ) : lotVolumes.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No lot volumes found</div>
        ) : (
          <div className="space-y-4">
            {lotVolumes.map((lot) => (
              <div
                key={lot._id}
                className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 border border-gray-200 rounded-md hover:bg-gray-50"
              >
                <div className="flex-1 w-full sm:w-auto">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lot Volume
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    value={lot.lotVolume}
                    onChange={(e) => handleVolumeChange(lot._id, e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-900 bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div className="flex-1 w-full sm:w-auto">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lot Value
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    value={lot.lotValue}
                    onChange={(e) => handleValueChange(lot._id, e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-900 bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <span className="text-sm font-medium text-gray-700">Selected</span>
                    <input
                      type="radio"
                      name="selectedLot"
                      checked={lot.selected}
                      onChange={() => handleSelect(lot._id)}
                      className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                    />
                  </label>
                </div>
                <div className="flex items-end">
                  <button
                    onClick={() => handleRemove(lot._id)}
                    className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-md transition-colors text-sm font-medium"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add New Button */}
        <div className="mt-6">
          <button
            onClick={handleAddNew}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Lot Volume</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default LotsVolume;

