import { Card, CardContent } from "@/components/ui/card";

export default function RightSidebar() {
  return (
    <div className="space-y-4 min-w-0 self-start">
      {/* Balance Overview */}
      <Card className="bg-gray-100 dark:bg-neutral-900 text-black dark:text-white rounded-md">
        <CardContent className="p-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Balance Overview
          </p>
          <h2 className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            $3,000.00
          </h2>
          <p className="text-xs text-gray-500">Estimated Total Balance</p>
        </CardContent>
      </Card>

      {/* Deposit Money */}
      <Card className="bg-gray-100 dark:bg-neutral-900 text-black dark:text-white rounded-md">
        <CardContent className="p-4">
          <p className="text-sm font-semibold">Deposit Money</p>
          <div className="flex space-x-2 mt-2">
            <input
              type="text"
              placeholder="Amount"
              className="flex-1 min-w-0 p-2 rounded bg-gray-200 dark:bg-neutral-800 text-black dark:text-white"
            />
            <select className="min-w-0 p-2 rounded bg-gray-200 dark:bg-neutral-800 text-black dark:text-white">
              <option>USD</option>
              <option>EUR</option>
            </select>
          </div>
          <button
            className="w-full mt-3 py-2 
                   bg-yellow-500 dark:bg-yellow-600 
                   hover:bg-yellow-600 dark:hover:bg-yellow-700 
                   text-white font-semibold rounded"
          >
            Deposit
          </button>
        </CardContent>
      </Card>

      {/* Withdraw Money */}
      <Card className="bg-gray-100 dark:bg-neutral-900 text-black dark:text-white rounded-md">
        <CardContent className="p-4">
          <p className="text-sm font-semibold">Withdraw Money</p>
          <div className="flex space-x-2 mt-2">
            <input
              type="text"
              placeholder="Amount"
              className="flex-1 min-w-0 p-2 rounded bg-gray-200 dark:bg-neutral-800 text-black dark:text-white"
            />
            <select className="min-w-0 p-2 rounded bg-gray-200 dark:bg-neutral-800 text-black dark:text-white">
              <option>USD</option>
              <option>EUR</option>
            </select>
          </div>
          <button
            className="w-full mt-3 py-2 
                   bg-yellow-500 dark:bg-yellow-600 
                   hover:bg-yellow-600 dark:hover:bg-yellow-700 
                   text-white font-semibold rounded"
          >
            Withdraw
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
