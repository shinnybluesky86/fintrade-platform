import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import {
  Eye,
  EyeOff,
  TrendingUp,
  Shield,
  Lock,
  Mail,
  User,
  Phone,
  Globe,
  CheckCircle,
  Chrome,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { authAPI } from "@/services/api";

const signUpSchema = z
  .object({
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    phone: z.string().min(10, "Phone number must be at least 10 digits"),
    country: z.string().min(1, "Please select a country"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string(),
    agreeTerms: z
      .boolean()
      .refine((val) => val === true, "You must agree to the terms"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type SignUpFormData = z.infer<typeof signUpSchema>;

const countries = [
  { code: "US", name: "United States", prefix: "+1" },
  { code: "GB", name: "United Kingdom", prefix: "+44" },
  { code: "DE", name: "Germany", prefix: "+49" },
  { code: "FR", name: "France", prefix: "+33" },
  { code: "IL", name: "Israel", prefix: "+972" },
  { code: "AE", name: "United Arab Emirates", prefix: "+971" },
  { code: "CN", name: "China", prefix: "+86" },
  { code: "JP", name: "Japan", prefix: "+81" },
  { code: "AU", name: "Australia", prefix: "+61" },
  { code: "CA", name: "Canada", prefix: "+1" },
];

export default function SignUp() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const navigate = useNavigate();
  const { toast } = useToast();

  // React Query mutation for sign up
  const { mutate: signUp, isPending: isLoading, error } = useMutation({
    mutationFn: (data: SignUpFormData) => authAPI.userSignUp({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      password: data.password,
      country: data.country,
    }),
    onSuccess: (response) => {
      if (response.success) {
        localStorage.setItem("userToken", response.token);
        localStorage.setItem("userEmail", response.user.email);
        localStorage.setItem(
          "userName",
          `${response.user.firstName} ${response.user.lastName}`
        );
        localStorage.setItem("userId", response.user.id);

        toast({
          title: "Account created successfully!",
          description: "Welcome to FinTrade. Your journey starts here.",
        });

        navigate("/trade");
      }
    },
    onError: (error: any) => {
      toast({
        title: "Registration failed",
        description:
          error.response?.data?.message ||
          "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<SignUpFormData>({
    resolver: zodResolver(signUpSchema),
  });

  const onSubmit = (data: SignUpFormData) => {
    signUp(data);
  };

  const handleGoogleSignUp = () => {
    window.location.href = "https://daimondrock-ai.com/api/auth/google";
  };

  const handleTwitterSignUp = () => {
    window.location.href = "https://daimondrock-ai.com/api/auth/twitter";
  };

  const features = [
    { icon: Shield, text: "Bank-level security" },
    { icon: TrendingUp, text: "Real-time market data" },
    { icon: Globe, text: "Global market access" },
    { icon: CheckCircle, text: "24/7 customer support" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-950 flex items-center justify-center p-4">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-cyan-500/10 to-blue-500/10"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-6xl grid lg:grid-cols-5 gap-8 z-10"
      >
        {/* Left Side - Branding */}
        <div className="hidden lg:flex lg:col-span-2 flex-col justify-center space-y-8 text-white">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="flex items-center space-x-3 mb-8">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-7 h-7 text-white" />
              </div>
              <h1 className="text-3xl font-bold">FinTrade</h1>
            </div>

            <h2 className="text-4xl font-bold mb-4">
              Start Your
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">
                Trading Journey
              </span>
            </h2>

            <p className="text-gray-300 text-lg mb-8">
              Join millions of traders worldwide and access the global financial
              markets
            </p>

            <div className="space-y-4">
              {features.map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className="flex items-center space-x-3"
                >
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-lg flex items-center justify-center">
                    <feature.icon className="w-5 h-5 text-cyan-400" />
                  </div>
                  <span className="text-gray-300">{feature.text}</span>
                </motion.div>
              ))}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mt-8 pt-8 border-t border-slate-700">
              <div>
                <div className="text-2xl font-bold text-blue-400">10M+</div>
                <div className="text-sm text-gray-400">Active Traders</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-cyan-400">$5B+</div>
                <div className="text-sm text-gray-400">Daily Volume</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-indigo-400">150+</div>
                <div className="text-sm text-gray-400">Countries</div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Right Side - Sign Up Form */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-3"
        >
          <Card className="bg-slate-900/90 backdrop-blur-xl border-slate-800 shadow-2xl">
            <div className="p-8">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">
                  Create Account
                </h2>
                <p className="text-gray-400">
                  Get started with your free trading account
                </p>
              </div>

              {/* Progress Steps */}
              <div className="flex items-center justify-between mb-8">
                {[1, 2, 3].map((step) => (
                  <div key={step} className="flex items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                        currentStep >= step
                          ? "bg-blue-600 text-white"
                          : "bg-slate-700 text-gray-400"
                      }`}
                    >
                      {step}
                    </div>
                    {step < 3 && (
                      <div
                        className={`w-24 h-1 ml-2 transition-colors ${
                          currentStep > step ? "bg-blue-600" : "bg-slate-700"
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                {/* Step 1: Personal Information */}
                {currentStep === 1 && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName" className="text-gray-300">
                          First Name
                        </Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                          <Input
                            id="firstName"
                            placeholder="John"
                            {...register("firstName")}
                            className="pl-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-gray-500 focus:border-blue-500"
                          />
                        </div>
                        {errors.firstName && (
                          <p className="text-red-400 text-xs">
                            {errors.firstName.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="lastName" className="text-gray-300">
                          Last Name
                        </Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                          <Input
                            id="lastName"
                            placeholder="Doe"
                            {...register("lastName")}
                            className="pl-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-gray-500 focus:border-blue-500"
                          />
                        </div>
                        {errors.lastName && (
                          <p className="text-red-400 text-xs">
                            {errors.lastName.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-gray-300">
                        Email Address
                      </Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <Input
                          id="email"
                          type="email"
                          placeholder="john.doe@example.com"
                          {...register("email")}
                          className="pl-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-gray-500 focus:border-blue-500"
                        />
                      </div>
                      {errors.email && (
                        <p className="text-red-400 text-xs">
                          {errors.email.message}
                        </p>
                      )}
                    </div>

                    <Button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold"
                    >
                      Continue
                    </Button>
                  </motion.div>
                )}

                {/* Step 2: Contact Information */}
                {currentStep === 2 && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-gray-300">
                        Phone Number
                      </Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <Input
                          id="phone"
                          type="tel"
                          placeholder="+1 234 567 8900"
                          {...register("phone")}
                          className="pl-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-gray-500 focus:border-blue-500"
                        />
                      </div>
                      {errors.phone && (
                        <p className="text-red-400 text-xs">
                          {errors.phone.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="country" className="text-gray-300">
                        Country
                      </Label>
                      <Select
                        onValueChange={(value) => setValue("country", value)}
                      >
                        <SelectTrigger className="bg-slate-800/50 border-slate-700 text-white">
                          <Globe className="w-4 h-4 mr-2 text-gray-500" />
                          <SelectValue placeholder="Select your country" />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-slate-700">
                          {countries.map((country) => (
                            <SelectItem
                              key={country.code}
                              value={country.code}
                              className="text-gray-300 hover:bg-slate-800"
                            >
                              {country.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.country && (
                        <p className="text-red-400 text-xs">
                          {errors.country.message}
                        </p>
                      )}
                    </div>

                    <div className="flex space-x-3">
                      <Button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        variant="outline"
                        className="flex-1 bg-transparent border-slate-700 text-gray-300 hover:bg-slate-800"
                      >
                        Back
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setCurrentStep(3)}
                        className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold"
                      >
                        Continue
                      </Button>
                    </div>
                  </motion.div>
                )}

                {/* Step 3: Password & Terms */}
                {currentStep === 3 && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-gray-300">
                        Password
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          {...register("password")}
                          className="pl-10 pr-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-gray-500 focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {errors.password && (
                        <p className="text-red-400 text-xs">
                          {errors.password.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="confirmPassword"
                        className="text-gray-300"
                      >
                        Confirm Password
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="••••••••"
                          {...register("confirmPassword")}
                          className="pl-10 pr-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-gray-500 focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {errors.confirmPassword && (
                        <p className="text-red-400 text-xs">
                          {errors.confirmPassword.message}
                        </p>
                      )}
                    </div>

                    <div className="flex items-start space-x-2">
                      <input
                        type="checkbox"
                        id="agreeTerms"
                        {...register("agreeTerms")}
                        className="mt-1 rounded bg-slate-800 border-slate-700"
                      />
                      <Label
                        htmlFor="agreeTerms"
                        className="text-gray-300 text-sm cursor-pointer"
                      >
                        I agree to the{" "}
                        <Link
                          to="/terms"
                          className="text-blue-400 hover:text-blue-300"
                        >
                          Terms of Service
                        </Link>{" "}
                        and{" "}
                        <Link
                          to="/privacy"
                          className="text-blue-400 hover:text-blue-300"
                        >
                          Privacy Policy
                        </Link>
                      </Label>
                    </div>
                    {errors.agreeTerms && (
                      <p className="text-red-400 text-xs">
                        {errors.agreeTerms.message}
                      </p>
                    )}

                    <div className="flex space-x-3">
                      <Button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        variant="outline"
                        className="flex-1 bg-transparent border-slate-700 text-gray-300 hover:bg-slate-800"
                      >
                        Back
                      </Button>
                      <Button
                        type="submit"
                        disabled={isLoading}
                        className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold"
                      >
                        {isLoading ? (
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{
                              duration: 1,
                              repeat: Number.POSITIVE_INFINITY,
                              ease: "linear",
                            }}
                            className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                          />
                        ) : (
                          "Create Account"
                        )}
                      </Button>
                    </div>
                  </motion.div>
                )}
              </form>

              {/* OAuth Section */}
              <div className="mt-6 space-y-4">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-700"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-slate-900 text-gray-400">
                      Or continue with
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    onClick={handleGoogleSignUp}
                    disabled={isLoading}
                    className="bg-slate-800 hover:bg-slate-700 text-white border border-slate-700"
                  >
                    <Chrome className="w-4 h-4 mr-2" />
                    Google
                  </Button>
                  <Button
                    type="button"
                    onClick={handleTwitterSignUp}
                    disabled={isLoading}
                    className="bg-slate-800 hover:bg-slate-700 text-white border border-slate-700"
                  >
                    <svg
                      className="w-4 h-4 mr-2"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                    X (Twitter)
                  </Button>
                </div>
              </div>

              <div className="mt-6 text-center">
                <p className="text-gray-400">
                  Already have an account?{" "}
                  <Link
                    to="/signin"
                    className="text-blue-400 hover:text-blue-300 font-semibold"
                  >
                    Sign in
                  </Link>
                </p>
              </div>
            </div>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}
