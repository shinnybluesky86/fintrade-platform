import type React from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { motion } from "framer-motion";
import {
  Eye,
  EyeOff,
  Shield,
  Lock,
  Mail,
  UserCog,
  Server,
  Users,
  ChartBar,
  Settings,
} from "lucide-react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type SignInFormData = z.infer<typeof signInSchema>;
// Get Admin API base URL - dynamically detect dev vs production
const getAdminApiUrl = () => {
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

const ADMIN_API_BASE = getAdminApiUrl();

// Small local badge helper
const Badge = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className: string;
}) => (
  <span
    className={`px-2 py-1 rounded-full text-xs font-medium border ${className}`}
  >
    {children}
  </span>
);

export default function AdminSignIn() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInFormData>({ resolver: zodResolver(signInSchema) });

  const onSubmit = async (data: SignInFormData) => {
    try {
      setIsLoading(true);

      // REAL login call (expects your admin backend from earlier)
      const res = await axios.post(`${ADMIN_API_BASE}/api/auth/login`, {
        email: data.email,
        password: data.password,
      });

      const { token, admin } = res.data;

      // Save the **real** JWT so Finance page can authenticate
      localStorage.setItem("adminToken", token);
      localStorage.setItem("adminEmail", admin.email);
      localStorage.setItem("adminRole", admin.role);
      localStorage.setItem("adminName", admin.name);

      toast({
        title: "Welcome to Admin Panel",
        description: `Logged in as ${admin.role.toUpperCase()}`,
      });
      navigate("/admin/dashboard");
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        "Login failed. Make sure the admin API is running and credentials are correct.";
      toast({ title: "Login error", description: msg, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const features = [
    {
      icon: Users,
      label: "User Management",
      desc: "Complete control over user accounts",
    },
    {
      icon: ChartBar,
      label: "Analytics & Reports",
      desc: "Real-time trading analytics",
    },
    {
      icon: Settings,
      label: "System Settings",
      desc: "Configure platform settings",
    },
    {
      icon: Shield,
      label: "Security Control",
      desc: "Advanced security management",
    },
  ];

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4 relative overflow-hidden">
      {/* BG */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:4rem_4rem]" />
        <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-950 to-black" />
      </div>
      <div className="absolute top-20 left-20 w-72 h-72 bg-white/5 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-20 right-20 w-96 h-96 bg-white/3 rounded-full blur-3xl animate-pulse delay-1000" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-6xl grid lg:grid-cols-2 gap-12 z-10"
      >
        {/* Left column (branding) — unchanged */}
        <div className="hidden lg:flex flex-col justify-center space-y-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="flex items-center space-x-4 mb-8">
              <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center">
                <UserCog className="w-8 h-8 text-black" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">FinTrade</h1>
                <p className="text-gray-400 text-sm">ADMIN PORTAL</p>
              </div>
            </div>

            <h2 className="text-5xl font-bold mb-4 text-white">
              Control Center
            </h2>
            <p className="text-gray-400 text-lg mb-12">
              Manage your trading platform with powerful admin tools
            </p>

            <div className="grid grid-cols-2 gap-4">
              {features.map((f, i) => (
                <motion.div
                  key={f.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-all"
                >
                  <f.icon className="w-6 h-6 text-white mb-2" />
                  <h3 className="text-white font-semibold text-sm">
                    {f.label}
                  </h3>
                  <p className="text-gray-500 text-xs mt-1">{f.desc}</p>
                </motion.div>
              ))}
            </div>

            <div className="flex space-x-8 mt-12 pt-8 border-t border-gray-800">
              <div>
                <div className="text-3xl font-bold text-white">10M+</div>
                <div className="text-sm text-gray-500">Users Managed</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-white">$5B+</div>
                <div className="text-sm text-gray-500">Total Volume</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-white">99.9%</div>
                <div className="text-sm text-gray-500">Uptime</div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Right column (form) */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="flex items-center justify-center"
        >
          <Card className="w-full max-w-md bg-white/5 backdrop-blur-2xl border-white/10 shadow-2xl">
            <div className="p-8">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Server className="w-8 h-8 text-black" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">
                  Admin Access
                </h2>
                <p className="text-gray-400 text-sm">
                  Enter your admin credentials to continue
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-gray-300">
                    Admin Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="admin@fintrade.com"
                      {...register("email")}
                      className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-white/30 h-12"
                    />
                  </div>
                  {errors.email && (
                    <p className="text-red-400 text-sm">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-gray-300">
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      {...register("password")}
                      className="pl-10 pr-10 bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-white/30 h-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-red-400 text-sm">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-12 bg-white text-black hover:bg-gray-200 font-semibold"
                >
                  {isLoading ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 1,
                        repeat: Number.POSITIVE_INFINITY,
                        ease: "linear",
                      }}
                      className="w-5 h-5 border-2 border-black border-t-transparent rounded-full"
                    />
                  ) : (
                    "Sign In to Admin Panel"
                  )}
                </Button>

                <div className="flex items-center justify-center space-x-2 text-xs text-gray-500">
                  <Shield className="w-3 h-3" />
                  <span>Protected by 2FA Authentication</span>
                </div>
              </form>

              {/* Demo creds (for reference) */}
              {/* <div className="mt-8 space-y-3">
                <p className="text-xs text-gray-400 text-center mb-3">
                  Demo Admin Accounts:
                </p>
                <div className="space-y-2">
                  <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-white font-medium">
                          Super Admin
                        </p>
                        <p className="text-xs text-gray-400">
                          superadmin@fintrade.com / super123
                        </p>
                      </div>
                      <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                        FULL
                      </Badge>
                    </div>
                  </div>
                  <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-white font-medium">Admin</p>
                        <p className="text-xs text-gray-400">
                          admin@fintrade.com / admin123
                        </p>
                      </div>
                      <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-xs">
                        LIMITED
                      </Badge>
                    </div>
                  </div>
                  <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-white font-medium">Worker</p>
                        <p className="text-xs text-gray-400">
                          worker@fintrade.com / worker123
                        </p>
                      </div>
                      <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">
                        BASIC
                      </Badge>
                    </div>
                  </div>
                </div>
              </div> */}
            </div>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}
