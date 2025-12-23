import type React from "react";
import { useEffect, useState, useMemo } from "react";
import { Menu as MenuIcon, Search, Plus, Edit, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { useAdminHeader } from "@/components/admin/herocontext";
import axios from "axios";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { symbolsGroups } from "@/config/symbols";

type Symbol = {
  _id: string;
  symbol: string;
  name: string;
  category: "Forex" | "Crypto" | "Commodities" | "Indices" | "Stocks";
  spread: number;
  enabled: boolean;
  minVolume: number;
  maxVolume: number;
  leverage: number;
  contractSize: number;
};

// Get Admin API base URL - dynamically detect dev vs production
const getAdminApiBase = () => {
  // Check for environment variable first
  if (import.meta.env.VITE_ADMIN_API_BASE) {
    return import.meta.env.VITE_ADMIN_API_BASE;
  }
  
  // Dynamically detect based on current hostname
  const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  
  if (isDevelopment) {
    return "http://localhost:5002";
  }
  
  // Production - strip www. and use admin subdomain
  const protocol = window.location.protocol;
  let hostname = window.location.hostname;
  // Remove www. prefix if present
  if (hostname.startsWith('www.')) {
    hostname = hostname.substring(4);
  }
  return `${protocol}//admin.${hostname}`;
};

const ADMIN_API_BASE = getAdminApiBase();

const ManageSymbols: React.FC = () => {
  const { setHero } = useAdminHeader();
  const [symbols, setSymbols] = useState<Symbol[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"All" | "Forex" | "Crypto" | "Commodities" | "Indices" | "Stocks">("All");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSymbol, setEditingSymbol] = useState<Symbol | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    symbol: "",
    name: "",
    category: "Forex" as "Forex" | "Crypto" | "Commodities" | "Indices" | "Stocks",
    spread: "",
    enabled: true,
    minVolume: "",
    maxVolume: "",
    leverage: "",
    contractSize: "",
  });

  // Fetch symbols from API
  const fetchSymbols = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("adminToken");
      
      if (!token) {
        console.error("No admin token found. Please log in.");
        setSymbols([]);
        return;
      }

      const response = await axios.get(`${ADMIN_API_BASE}/api/admin/symbols`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        timeout: 10000, // 10 second timeout
      });

      if (response.data.success) {
        setSymbols(response.data.symbols || []);
      } else {
        console.error("Failed to fetch symbols:", response.data.message);
        setSymbols([]);
      }
    } catch (error: any) {
      console.error("Error fetching symbols:", error);
      
      if (error.code === "ERR_NETWORK" || error.message === "Network Error") {
        console.error(
          `Cannot connect to backend server at ${ADMIN_API_BASE}. Please ensure the backend server is running.`
        );
      } else if (error.response) {
        // Server responded with error status
        console.error("Server error:", error.response.status, error.response.data);
        if (error.response.status === 401) {
          console.error("Unauthorized. Please log in again.");
        }
      }
      
      setSymbols([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setHero({
      title: "Manage Symbols",
      subtitle: "Configure and manage trading symbols",
    });

    fetchSymbols();
  }, [setHero]);

  const filteredSymbols = symbols.filter(
    (symbol) => {
      const matchesSearch = 
        symbol.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
        symbol.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        symbol.category.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesCategory = selectedCategory === "All" || symbol.category === selectedCategory;
      
      return matchesSearch && matchesCategory;
    }
  );

  const toggleSymbol = async (id: string) => {
    try {
      const token = localStorage.getItem("adminToken");
      const response = await axios.patch(
        `${ADMIN_API_BASE}/api/admin/symbols/${id}/toggle`,
        {},
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : undefined,
          },
        }
      );

      if (response.data.success) {
        setSymbols(
          symbols.map((symbol) =>
            symbol._id === id ? response.data.symbol : symbol
          )
        );
      } else {
        console.error("Failed to toggle symbol:", response.data.message);
        alert("Failed to toggle symbol status");
      }
    } catch (error: any) {
      console.error("Error toggling symbol:", error);
      alert(error.response?.data?.message || "Failed to toggle symbol status");
    }
  };

  const openAddModal = () => {
    setEditingSymbol(null);
    setFormData({
      symbol: "",
      name: "",
      category: "Forex",
      spread: "",
      enabled: true,
      minVolume: "",
      maxVolume: "",
      leverage: "",
      contractSize: "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (symbol: Symbol) => {
    setEditingSymbol(symbol);
    setFormData({
      symbol: symbol.symbol,
      name: symbol.name,
      category: symbol.category,
      spread: symbol.spread.toString(),
      enabled: symbol.enabled,
      minVolume: symbol.minVolume.toString(),
      maxVolume: symbol.maxVolume.toString(),
      leverage: symbol.leverage.toString(),
      contractSize: symbol.contractSize ? symbol.contractSize.toString() : "",
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setSubmitting(true);
      const token = localStorage.getItem("adminToken");
      const payload = {
        symbol: formData.symbol,
        name: formData.name,
        category: formData.category,
        spread: Number.parseFloat(formData.spread),
        enabled: formData.enabled,
        minVolume: Number.parseFloat(formData.minVolume),
        maxVolume: Number.parseFloat(formData.maxVolume),
        leverage: Number.parseInt(formData.leverage),
        contractSize: Number.parseFloat(formData.contractSize),
      };

      let response;
      if (editingSymbol) {
        // Update existing symbol
        response = await axios.put(
          `${ADMIN_API_BASE}/api/admin/symbols/${editingSymbol._id}`,
          payload,
          {
            headers: {
              Authorization: token ? `Bearer ${token}` : undefined,
            },
          }
        );
      } else {
        // Create new symbol
        response = await axios.post(
          `${ADMIN_API_BASE}/api/admin/symbols`,
          payload,
          {
            headers: {
              Authorization: token ? `Bearer ${token}` : undefined,
            },
          }
        );
      }

      if (response.data.success) {
        // Refresh symbols list
        await fetchSymbols();
        setIsModalOpen(false);
        setEditingSymbol(null);
      } else {
        alert(response.data.message || "Failed to save symbol");
      }
    } catch (error: any) {
      console.error("Error saving symbol:", error);
      alert(error.response?.data?.message || "Failed to save symbol");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this symbol?")) {
      return;
    }

    try {
      const token = localStorage.getItem("adminToken");
      const response = await axios.delete(
        `${ADMIN_API_BASE}/api/admin/symbols/${id}`,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : undefined,
          },
        }
      );

      if (response.data.success) {
        // Refresh symbols list
        await fetchSymbols();
      } else {
        alert(response.data.message || "Failed to delete symbol");
      }
    } catch (error: any) {
      console.error("Error deleting symbol:", error);
      alert(error.response?.data?.message || "Failed to delete symbol");
    }
  };

  // Get available symbols for the selected category
  const availableSymbols = useMemo(() => {
    if (!formData.category) return [];
    
    // Map category names (Index -> Indices)
    const categoryMap: Record<string, string> = {
      "Forex": "Forex",
      "Crypto": "Crypto",
      "Commodities": "Commodities",
      "Indices": "Index",
      "Stocks": "Stocks",
    };
    
    const mappedCategory = categoryMap[formData.category] || formData.category;
    const group = symbolsGroups.find((g) => g.name === mappedCategory);
    
    return group?.symbols || [];
  }, [formData.category]);

  // When category changes, reset symbol if it's not in the new category
  useEffect(() => {
    if (formData.category && availableSymbols.length > 0) {
      const symbolExists = availableSymbols.some(
        (s) => s.name === formData.symbol
      );
      if (!symbolExists && formData.symbol) {
        setFormData((prev) => ({ ...prev, symbol: "" }));
      }
    }
  }, [formData.category, formData.symbol, availableSymbols]);

  return (
    <div className="space-y-6">      {/* Category Filter Buttons */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        <div className="flex flex-wrap gap-3">
          {(["All", "Forex", "Crypto", "Indices", "Commodities", "Stocks"] as const).map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-6 py-2.5 rounded-lg font-semibold transition-all ${
                selectedCategory === category
                  ? "bg-violet-600 text-white shadow-md"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>
      {/* Header Actions */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search symbols..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-violet-500 focus:border-transparent"
            />
          </div>
          <Button onClick={openAddModal} className="bg-violet-600 hover:bg-violet-700">
            <Plus className="w-4 h-4" />
            <span>Add Symbol</span>
          </Button>
        </div>
      </div>

      {/* Symbols Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Trading Symbols</h2>
          <p className="text-sm text-gray-500 mt-1">
            {filteredSymbols.length} symbol(s) found
          </p>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading symbols...</div>
        ) : filteredSymbols.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No symbols found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Symbol
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Spread
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Min Volume
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Max Volume
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Leverage
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contract Size
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredSymbols.map((symbol) => (
                  <tr key={symbol._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {symbol.symbol}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {symbol.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                        {symbol.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {symbol.spread}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {symbol.minVolume}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {symbol.maxVolume}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      1:{symbol.leverage}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {symbol.contractSize ? symbol.contractSize.toLocaleString() : ""}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => toggleSymbol(symbol._id)}
                        className="flex items-center gap-2"
                      >
                        {symbol.enabled ? (
                          <ToggleRight className="w-6 h-6 text-green-600" />
                        ) : (
                          <ToggleLeft className="w-6 h-6 text-gray-400" />
                        )}
                        <span
                          className={`text-sm ${
                            symbol.enabled ? "text-green-600" : "text-gray-400"
                          }`}
                        >
                          {symbol.enabled ? "Enabled" : "Disabled"}
                        </span>
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(symbol)}
                          className="text-violet-600 hover:text-violet-900"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(symbol._id)}
                          className="text-red-600 hover:text-red-900"
                        >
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

      {/* Add/Edit Symbol Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle>
              {editingSymbol ? "Edit Symbol" : "Add New Symbol"}
            </DialogTitle>
            <DialogDescription>
              {editingSymbol
                ? "Update the symbol information below."
                : "Fill in the details to add a new trading symbol."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              {/* Category field moved to top */}
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="category" className="text-right">
                  Category *
                </Label>
                <Select
                  value={formData.category}
                  onValueChange={(value: "Forex" | "Crypto" | "Commodities" | "Indices" | "Stocks") =>
                    setFormData({ ...formData, category: value, symbol: "" })
                  }
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="Forex">Forex</SelectItem>
                    <SelectItem value="Crypto">Crypto</SelectItem>
                    <SelectItem value="Commodities">Commodities</SelectItem>
                    <SelectItem value="Indices">Indices</SelectItem>
                    <SelectItem value="Stocks">Stocks</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {/* Symbol field as dropdown - only shows when category is selected */}
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="symbol" className="text-right">
                  Symbol *
                </Label>
                {formData.category && availableSymbols.length > 0 ? (
                  <Select
                    value={formData.symbol}
                    onValueChange={(value) => {
                      const selectedSymbol = availableSymbols.find((s) => s.name === value);
                      setFormData({
                        ...formData,
                        symbol: value,
                        name: selectedSymbol?.displayName || value,
                      });
                    }}
                  >
                    <SelectTrigger className="col-span-3">
                      <SelectValue placeholder="Select symbol" />
                    </SelectTrigger>
                    <SelectContent 
                      className="bg-white !max-h-[300px]" 
                      position="popper"
                    >
                      {availableSymbols.map((symbol) => (
                        <SelectItem key={symbol.name} value={symbol.name}>
                          {symbol.name} - {symbol.displayName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id="symbol"
                    value={formData.symbol}
                    onChange={(e) =>
                      setFormData({ ...formData, symbol: e.target.value })
                    }
                    className="col-span-3"
                    placeholder="Select category first"
                    disabled
                    required
                  />
                )}
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">
                  Name *
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="col-span-3"
                  placeholder="e.g., Euro / US Dollar"
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="spread" className="text-right">
                  Spread *
                </Label>
                <Input
                  id="spread"
                  type="number"
                  step="0.0001"
                  value={formData.spread}
                  onChange={(e) =>
                    setFormData({ ...formData, spread: e.target.value })
                  }
                  className="col-span-3"
                  placeholder="e.g., 0.0001"
                  required
                  min="0"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="minVolume" className="text-right">
                  Min Volume *
                </Label>
                <Input
                  id="minVolume"
                  type="number"
                  step="0.001"
                  value={formData.minVolume}
                  onChange={(e) =>
                    setFormData({ ...formData, minVolume: e.target.value })
                  }
                  className="col-span-3"
                  placeholder="e.g., 0.01"
                  required
                  min="0"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="maxVolume" className="text-right">
                  Max Volume *
                </Label>
                <Input
                  id="maxVolume"
                  type="number"
                  step="0.1"
                  value={formData.maxVolume}
                  onChange={(e) =>
                    setFormData({ ...formData, maxVolume: e.target.value })
                  }
                  className="col-span-3"
                  placeholder="e.g., 100"
                  required
                  min="0"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="leverage" className="text-right">
                  Leverage *
                </Label>
                <Input
                  id="leverage"
                  type="number"
                  value={formData.leverage}
                  onChange={(e) =>
                    setFormData({ ...formData, leverage: e.target.value })
                  }
                  className="col-span-3"
                  placeholder="e.g., 500"
                  required
                  min="1"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="contractSize" className="text-right">
                  Contract Size *
                </Label>
                <Input
                  id="contractSize"
                  type="number"
                  value={formData.contractSize}
                  onChange={(e) =>
                    setFormData({ ...formData, contractSize: e.target.value })
                  }
                  className="col-span-3"
                  placeholder={formData.category === "Forex" || formData.category === "Commodities" ? "e.g., 100000" : "e.g., 1"}
                  required
                  min="1"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="enabled" className="text-right">
                  Status
                </Label>
                <div className="col-span-3 flex items-center gap-2">
                  <input
                    id="enabled"
                    type="checkbox"
                    checked={formData.enabled}
                    onChange={(e) =>
                      setFormData({ ...formData, enabled: e.target.checked })
                    }
                    className="w-4 h-4 text-violet-600 border-gray-300 rounded focus:ring-violet-500"
                  />
                  <Label htmlFor="enabled" className="font-normal cursor-pointer">
                    Enabled
                  </Label>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="bg-violet-600 hover:bg-violet-700"
                disabled={submitting}
              >
                {submitting ? "Saving..." : editingSymbol ? "Update Symbol" : "Add Symbol"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ManageSymbols;

