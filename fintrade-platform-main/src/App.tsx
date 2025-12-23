import type React from "react";
import { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";

// Auth Pages
import SignIn from "@/pages/auth/SignIn";
import SignUp from "@/pages/auth/SignUp";
import OAuthCallback from "@/pages/auth/OAuthCallback";
// User Pages
import MasterGateway from "@/pages/user/MasterGateway";
import UserDashboard from "@/pages/user/Dashboard";
import TradingView from "@/pages/user/TradingView";
import WithdrawHistory from "@/pages/user/WithdrawHistory";
import TransactionHistory from "@/pages/user/TransactionHistory";
import Signals from "@/pages/user/Signals";
import Portfolio from "@/pages/user/Portfolio";
import CoverPage from "@/pages/user/CoverPage";
import Benefits from "@/pages/user/Benefits";
import AccountTypes from "@/pages/user/accounttypes";
import Message from "@/pages/user/Message";
import Unlock from "@/pages/user/Unlock";
import AccountDetailsPage from "@/pages/user/AccountDetails";
import ManageAccountsPage from "@/pages/user/ManageAccounts";
import TransactionHistoryPage from "@/pages/user/TransactionHistory";
import ViewQuestionnairePage from "@/pages/user/ViewQuestionnaire";
import InviteFriendPage from "@/pages/user/InviteFriend";
import GetMobileAppPage from "@/pages/user/GetMobileApp";
import VerificationCenterPage from "./pages/user/Verification";
import DepositPage from "@/pages/user/DepositHistory";
import OrderPositions from "@/pages/user/OpenPositions";
import Orders from "@/pages/user/Orders";
import ClosedPositions from "@/pages/user/ClosedPositions";
import Funds from "@/pages/user/Funds";
// Admin Pages
import AdminMasterGateway from "@/pages/admin/MasterGateway";
import AdminSignIn from "@/pages/admin/SignIn";
import AdminDashboardPage from "@/pages/admin/Dashboard";
import WorkerManagement from "@/pages/admin/WorkerManagement";
import UsersManagement from "@/pages/admin/UsersManagement";
import Finance from "@/pages/admin/Finance";
import Reports from "@/pages/admin/Reports";
import Settings from "@/pages/admin/Settings";
import KycPage from "@/pages/admin/Kyc";
import AdminHeaderTabs from "./components/admin/header";
import ActiveUsers from "@/pages/admin/ActiveUsers";
import ClientManagement from "./pages/admin/ClientManagement";
import Permissions from "@/pages/admin/Permissions";
// Manager Trading Pages
import ManagerOrders from "@/pages/admin/ManagerTrading/Orders";
import MarginLevel from "@/pages/admin/ManagerTrading/MarginLevel";
import ManageSymbols from "@/pages/admin/ManagerTrading/ManageSymbols";
import VIPGroups from "@/pages/admin/ManagerTrading/VIPGroups";
import LotsVolume from "@/pages/admin/ManagerTrading/LotsVolume";
// Layouts
import UserLayout from "@/layouts/UserLayout";
import AdminLayout from "@/layouts/AdminLayout";

// Protected Route Component
const ProtectedRoute = ({
  children,
  type,
}: {
  children: React.ReactNode;
  type: "user" | "admin";
}) => {
  const token = localStorage.getItem(
    type === "user" ? "userToken" : "adminToken"
  );
  const masterAccess = localStorage.getItem(
    type === "user" ? "masterAccessToken_user" : "masterAccessToken_admin"
  );

  // Check master access first
  if (!masterAccess) {
    return (
      <Navigate
        to={type === "user" ? "/user/master-gateway" : "/admin/master-gateway"}
        replace
      />
    );
  }

  // Then check user token
  if (!token) {
    return <Navigate to={type === "user" ? "/signin" : "/admin/signin"} />;
  }

  return <>{children}</>;
};

function App() {
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  // Create QueryClient with mobile-friendly configuration
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000, // Data is fresh for 1 second
        refetchInterval: 500, // Refetch every 500ms for live updates
        retry: 3, // Retry failed requests 3 times
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
        refetchOnWindowFocus: false, // Don't refetch on window focus
        refetchOnReconnect: true, // Refetch when reconnecting
      },
      mutations: {
        retry: 2, // Retry mutations 2 times
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
      },
    },
  });

  useEffect(() => {
    // Apply theme to document
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <div className="min-h-screen">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<CoverPage />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/auth/callback" element={<OAuthCallback />} />
          <Route path="/auth/google/callback" element={<OAuthCallback />} />

          {/* User Master Gateway */}
          <Route path="/user/master-gateway" element={<MasterGateway />} />

          {/* User Routes */}

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <UserDashboard />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trade"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <TradingView />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/accounttypes"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <AccountTypes />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/benefits"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <Benefits />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/message"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <Message />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/unlock"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <Unlock />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/account-details"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <AccountDetailsPage />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/manage-accounts"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <ManageAccountsPage />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/transactions"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <TransactionHistoryPage />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/deposit"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <DepositPage />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/withdraw"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <WithdrawHistory />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/questionnaire"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <ViewQuestionnairePage />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/mobile-app"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <GetMobileAppPage />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/verification"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <VerificationCenterPage />
                </UserLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/invite"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <InviteFriendPage />
                </UserLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/signals"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <Signals />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/portfolio"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <Portfolio />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/positions"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <OrderPositions />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <Orders />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <ClosedPositions />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/funds"
            element={
              <ProtectedRoute type="user">
                <UserLayout theme={theme} setTheme={setTheme}>
                  <Funds />
                </UserLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/accounts/:id"
            element={
              <ProtectedRoute type="admin">
                <>
                  <AdminHeaderTabs />
                  <ClientManagement />
                </>
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route path="/admin/master-gateway" element={<AdminMasterGateway />} />
          <Route path="/admin/signin" element={<AdminSignIn />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute type="admin">
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            {/* /admin -> /admin/dashboard */}
            <Route index element={<Navigate to="dashboard" replace />} />

            {/* Admin pages under the layout */}
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="workers" element={<WorkerManagement />} />
            <Route path="users" element={<UsersManagement />} />
            <Route path="finance" element={<Finance />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
            <Route path="kyc" element={<KycPage />} />
            <Route path="active-users" element={<ActiveUsers />} />
            <Route path="permissions" element={<Permissions />} />
            {/* Manager Trading Routes */}
            <Route
              path="manager-trading"
              element={<Navigate to="manager-trading/orders/open" replace />}
            />
            <Route path="manager-trading/orders/:status" element={<ManagerOrders />} />
            <Route path="manager-trading/margin-level" element={<MarginLevel />} />
            <Route path="manager-trading/manage-symbols" element={<ManageSymbols />} />
            <Route path="manager-trading/vip-groups" element={<VIPGroups />} />
            <Route path="manager-trading/lots-volume" element={<LotsVolume />} />
          </Route>
        </Routes>
        <Toaster />
      </div>
    </Router>
    </QueryClientProvider>
  );
}

export default App;
