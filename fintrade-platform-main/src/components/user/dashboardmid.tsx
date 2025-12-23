import { Card, CardContent } from "@/components/ui/card";

export default function MiddleCards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-2 gap-y-2 content-start auto-rows-min self-start">
      <Card className="bg-neutral-900 text-white rounded-md dark:bg-neutral-900 dark:text-white bg-gray-100 text-gray-900">
        <CardContent className="p-4">
          <p className="text-sm text-gray-400 dark:text-gray-400">Open Orders</p>
          <h2 className="text-xl font-semibold">1</h2>
        </CardContent>
      </Card>

      <Card className="bg-gray-100 text-gray-900 rounded-md dark:bg-neutral-900 dark:text-white">
        <CardContent className="p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Closed Orders</p>
          <h2 className="text-xl font-semibold">34</h2>
        </CardContent>
      </Card>

      <Card className="bg-gray-100 text-gray-900 rounded-md dark:bg-neutral-900 dark:text-white">
        <CardContent className="p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">P and L</p>
          <h2 className="text-xl font-semibold text-red-600 dark:text-red-500">
            -$576,769.74
          </h2>
        </CardContent>
      </Card>

      <Card className="bg-gray-100 text-gray-900 rounded-md dark:bg-neutral-900 dark:text-white">
        <CardContent className="p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Deposit</p>
          <h2 className="text-xl font-semibold">$422,505</h2>
        </CardContent>
      </Card>

      <Card className="bg-gray-100 text-gray-900 rounded-md dark:bg-neutral-900 dark:text-white">
        <CardContent className="p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Withdraw</p>
          <h2 className="text-xl font-semibold">$100</h2>
        </CardContent>
      </Card>

      <Card className="bg-gray-100 text-gray-900 rounded-md dark:bg-neutral-900 dark:text-white">
        <CardContent className="p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Pending Tickets</p>
          <h2 className="text-xl font-semibold">0</h2>
        </CardContent>
      </Card>
    </div>
  );
}
