import type React from "react";
import { useEffect, useState, useMemo } from "react";
import { Percent, Search, RefreshCw, ChevronDown } from "lucide-react";
import { useAdminHeader } from "@/components/admin/herocontext";

type TimeFilter = "Today" | "Yesterday" | "This week" | "Last week" | "This Month" | "Last Month" | "All Time" | "By Date";

type AccountMargin = {
  _id: string;
  id: string;
  accountId: string;
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  country: string;
  balance: number;
  equity: number;
  pl: number;
  marginLevel: number;
  usedMargin: number;
  freeMargin: number;
  credit: number;
  bonus: number;
  depositAmount: number;
  withdrawAmount: number;
  lastLogin: string;
};

const MarginLevel: React.FC = () => {
  const { setHero } = useAdminHeader();
  const [accounts, setAccounts] = useState<AccountMargin[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Time filter state
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("All Time");
  
  // Input states (for form inputs)
  const [inputFilters, setInputFilters] = useState({
    id: "",
    name: "",
    email: "",
    mobile: "",
    country: "All",
  });

  // Applied filter states (used for actual filtering)
  const [appliedFilters, setAppliedFilters] = useState({
    id: "",
    name: "",
    email: "",
    mobile: "",
    country: "All",
  });

  useEffect(() => {
    setHero({
      title: "Margin Level",
      subtitle: "Monitor account margin levels and risk management",
    });

    // Simulate API call
    setTimeout(() => {
      setAccounts([
        {
          _id: "1",
          id: "1",
          accountId: "ACC-001",
          firstName: "John",
          lastName: "Doe",
          email: "john.doe@example.com",
          mobile: "96555480419",
          country: "Kuwait",
          balance: 10000,
          equity: 10500,
          pl: 500,
          marginLevel: 525.0,
          usedMargin: 2000,
          freeMargin: 8500,
          credit: 0,
          bonus: 100,
          depositAmount: 12000,
          withdrawAmount: 2000,
          lastLogin: new Date().toISOString(),
        },
        {
          _id: "2",
          id: "2",
          accountId: "ACC-002",
          firstName: "Jane",
          lastName: "Smith",
          email: "jane.smith@example.com",
          mobile: "96555480420",
          country: "UAE",
          balance: 5000,
          equity: 4800,
          pl: -200,
          marginLevel: 320.0,
          usedMargin: 1500,
          freeMargin: 3300,
          credit: 0,
          bonus: 50,
          depositAmount: 5500,
          withdrawAmount: 500,
          lastLogin: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          _id: "3",
          id: "3",
          accountId: "ACC-003",
          firstName: "Bob",
          lastName: "Johnson",
          email: "bob.johnson@example.com",
          mobile: "96555480421",
          country: "Saudi Arabia",
          balance: 3000,
          equity: 2500,
          pl: -500,
          marginLevel: 125.0,
          usedMargin: 2000,
          freeMargin: 500,
          credit: 0,
          bonus: 0,
          depositAmount: 3000,
          withdrawAmount: 0,
          lastLogin: new Date(Date.now() - 86400000).toISOString(),
        },
        {
          _id: "4",
          id: "4",
          accountId: "ACC-004",
          firstName: "Alice",
          lastName: "Brown",
          email: "alice.brown@example.com",
          mobile: "96555480422",
          country: "Kuwait",
          balance: 2000,
          equity: 1500,
          pl: -500,
          marginLevel: 83.3,
          usedMargin: 1800,
          freeMargin: -300,
          credit: 0,
          bonus: 0,
          depositAmount: 2000,
          withdrawAmount: 0,
          lastLogin: new Date(Date.now() - 172800000).toISOString(),
        },
      ]);
      setLoading(false);
    }, 500);
  }, [setHero]);

  // Time filter helper functions
  const getTimeRange = (filter: TimeFilter): { start: Date | null; end: Date | null } => {
    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    
    switch (filter) {
      case "Today": {
        const end = new Date(today);
        end.setHours(23, 59, 59, 999);
        return { start: today, end };
      }
      case "Yesterday": {
        const start = new Date(today);
        start.setDate(start.getDate() - 1);
        const end = new Date(start);
        end.setHours(23, 59, 59, 999);
        return { start, end };
      }
      case "This week": {
        const start = new Date(today);
        const day = start.getDay();
        const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Monday
        start.setDate(diff);
        return { start, end: now };
      }
      case "Last week": {
        const start = new Date(today);
        const day = start.getDay();
        const diff = start.getDate() - day + (day === 0 ? -6 : 1) - 7; // Last Monday
        start.setDate(diff);
        const end = new Date(start);
        end.setDate(end.getDate() + 6);
        end.setHours(23, 59, 59, 999);
        return { start, end };
      }
      case "This Month": {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        return { start, end: now };
      }
      case "Last Month": {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
        return { start, end };
      }
      case "All Time":
        return { start: null, end: null };
      case "By Date":
        return { start: null, end: null }; // Will be handled by date picker
      default:
        return { start: null, end: null };
    }
  };

  const filteredAccounts = useMemo(() => {
    let filtered = [...accounts];

    // Time filter (based on last login)
    if (timeFilter !== "All Time" && timeFilter !== "By Date") {
      const { start, end } = getTimeRange(timeFilter);
      if (start && end) {
        filtered = filtered.filter((account) => {
          const loginDate = new Date(account.lastLogin);
          return loginDate >= start && loginDate <= end;
        });
      }
    }

    // ID filter
    if (appliedFilters.id) {
      filtered = filtered.filter(
        (account) =>
          account.id.toLowerCase().includes(appliedFilters.id.toLowerCase()) ||
          account.accountId.toLowerCase().includes(appliedFilters.id.toLowerCase())
      );
    }

    // Name filter
    if (appliedFilters.name) {
      filtered = filtered.filter((account) =>
        `${account.firstName} ${account.lastName}`.toLowerCase().includes(appliedFilters.name.toLowerCase())
      );
    }

    // Email filter
    if (appliedFilters.email) {
      filtered = filtered.filter((account) =>
        account.email.toLowerCase().includes(appliedFilters.email.toLowerCase())
      );
    }

    // Mobile filter
    if (appliedFilters.mobile) {
      filtered = filtered.filter((account) =>
        account.mobile.includes(appliedFilters.mobile)
      );
    }

    // Country filter
    if (appliedFilters.country !== "All") {
      filtered = filtered.filter((account) => account.country === appliedFilters.country);
    }

    return filtered;
  }, [accounts, timeFilter, appliedFilters]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    const year = d.getUTCFullYear();
    const month = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    const hours = String(d.getUTCHours()).padStart(2, "0");
    const minutes = String(d.getUTCMinutes()).padStart(2, "0");
    return `${day}/${month}/${year} ${hours}:${minutes} UTC`;
  };

  const getMarginLevelColor = (level: number) => {
    if (level >= 200) return "text-green-600";
    if (level >= 100) return "text-yellow-600";
    return "text-red-600";
  };

  const timeFilters: TimeFilter[] = [
    "Today",
    "Yesterday",
    "This week",
    "Last week",
    "This Month",
    "Last Month",
    "All Time",
    "By Date",
  ];

  const countries = ["All", "Kuwait", "UAE", "Saudi Arabia", "Qatar", "Bahrain", "Oman"];

  const handleSearch = () => {
    // Apply the input filters when search button is clicked
    setAppliedFilters({ ...inputFilters });
  };

  const handleReset = () => {
    setInputFilters({
      id: "",
      name: "",
      email: "",
      mobile: "",
      country: "All",
    });
    setAppliedFilters({
      id: "",
      name: "",
      email: "",
      mobile: "",
      country: "All",
    });
  };

  // Pagination display (informational only)
  const totalItems = filteredAccounts.length;
  const displayStart = totalItems > 0 ? 1 : 0;
  const displayEnd = totalItems;

  return (
    <div className="space-y-6">
      {/* Time Filter Tabs */}
      <div className="bg-white rounded-lg shadow-sm">
        <div className="px-4 py-3 border-b border-gray-200">
          <div className="flex flex-wrap items-center gap-4">
            {timeFilters.map((filter) => (
              <button
                key={filter}
                onClick={() => setTimeFilter(filter)}
                className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                  timeFilter === filter
                    ? "bg-blue-600 text-white rounded"
                    : "text-blue-600 hover:text-blue-800"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Detailed Search and Filter Section */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              ID
            </label>
            <input
              type="text"
              placeholder="ID"
              value={inputFilters.id}
              onChange={(e) =>
                setInputFilters({ ...inputFilters, id: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Name
            </label>
            <input
              type="text"
              placeholder="Name"
              value={inputFilters.name}
              onChange={(e) =>
                setInputFilters({ ...inputFilters, name: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              email
            </label>
            <input
              type="text"
              placeholder="email"
              value={inputFilters.email}
              onChange={(e) =>
                setInputFilters({ ...inputFilters, email: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              mobile
            </label>
            <input
              type="text"
              placeholder="mobile"
              value={inputFilters.mobile}
              onChange={(e) =>
                setInputFilters({ ...inputFilters, mobile: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Country
            </label>
            <div className="relative">
              <select
                value={inputFilters.country}
                onChange={(e) =>
                  setInputFilters({
                    ...inputFilters,
                    country: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm appearance-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value="All">Select One</option>
                {countries.filter(c => c !== "All").map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <button
              onClick={handleSearch}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-md transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={handleReset}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-500 text-white hover:bg-gray-600 rounded-md transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Pagination Info */}
      <div className="bg-white rounded-lg shadow-sm px-4 py-2">
        <p className="text-sm text-gray-600">
          {displayStart} - {displayEnd} of {totalItems}
        </p>
      </div>

      {/* Accounts Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading accounts...</div>
        ) : filteredAccounts.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No accounts found
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-blue-600">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    First Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Last Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Balance
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Equity
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    P/L
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Margin Level
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Used Margin
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Free Margin
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Credit
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Bonus
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Deposit Amount
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Withdraw Amount
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                    Last login
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAccounts.map((account) => (
                  <tr key={account._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {account.id}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {account.firstName}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {account.lastName}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(account.balance)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(account.equity)}
                    </td>
                    <td
                      className={`px-4 py-3 whitespace-nowrap text-sm font-medium ${
                        account.pl >= 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {formatCurrency(account.pl)}
                    </td>
                    <td
                      className={`px-4 py-3 whitespace-nowrap text-sm font-semibold ${getMarginLevelColor(
                        account.marginLevel
                      )}`}
                    >
                      {account.marginLevel.toFixed(2)}%
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(account.usedMargin)}
                    </td>
                    <td
                      className={`px-4 py-3 whitespace-nowrap text-sm font-medium ${
                        account.freeMargin < 0 ? "text-red-600" : "text-gray-900"
                      }`}
                    >
                      {formatCurrency(account.freeMargin)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(account.credit)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(account.bonus)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(account.depositAmount)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(account.withdrawAmount)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(account.lastLogin)}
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

export default MarginLevel;

