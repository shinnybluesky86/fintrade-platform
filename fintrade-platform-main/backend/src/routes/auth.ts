import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import passport from "passport";
import { User } from "../models/User.js";
import Account from "../models/Account.js";
import { requireAuth, type AuthedRequest } from "../middlewares/auth.js";

const router = express.Router();

// token utils
const generateToken = (id: string, role = "user") =>
  jwt.sign({ id, role }, process.env.JWT_SECRET || "secret", {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });

// User Registration
router.post("/user/register", async (req, res) => {
  try {
    const { firstName, lastName, email, phone, password, country } = req.body;

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "User already exists" });

    const user = await User.create({
      firstName,
      lastName,
      email,
      phone,
      password,
      country,
      balance: 0,
      tradingBalance: 0,
      isVerified: false,
      createdAt: new Date(),
    });

    // create default demo + live accounts
    const demo = new Account({
      userId: user._id,
      type: "demo",
      platform: "MT5",
      leverage: "1:400",
      currency: "USD",
      balance: 10000,
      equity: 10000,
      credit: 0,
      verified: true,
    });

    const live = new Account({
      userId: user._id,
      type: "live",
      platform: "MT5",
      leverage: "1:400",
      currency: "USD",
      balance: 0,
      equity: 0,
      credit: 0,
      verified: false,
    });

    await Promise.all([demo.save(), live.save()]);

    // ✅ Set the user's current account to the DEMO account on first signup
    await User.updateOne(
      { _id: user._id },
      { $set: { currentAccount: demo._id } }
    );

    const token = generateToken(user._id.toString(), "user");

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: "user",
      },
      token,
      accounts: [
        {
          mongoId: demo._id.toString(),
          accountId: demo.accountId,
          type: demo.type,
          currency: demo.currency,
          balance: demo.balance,
          credit: demo.credit,
          equity: demo.equity,
          verified: demo.verified,
        },
        {
          mongoId: live._id.toString(),
          accountId: live.accountId,
          type: live.type,
          currency: live.currency,
          balance: live.balance,
          credit: live.credit,
          equity: live.equity,
          verified: live.verified,
        },
      ],
    });
  } catch (error: any) {
    console.error("Registration error:", error);
    return res
      .status(500)
      .json({ message: error.message || "Registration failed" });
  }
});

// User Login
router.post("/user/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });

    const token = generateToken(user._id.toString(), "user");
    return res.json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: "user",
        balance: user.balance,
        tradingBalance: user.tradingBalance,
      },
      token,
    });
  } catch (error: any) {
    console.error("Login error:", error);
    return res.status(500).json({ message: error.message || "Login failed" });
  }
});

// Google OAuth
// Check if Google OAuth is configured
const isGoogleOAuthConfigured = () => {
  const clientID = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return !!(clientID && clientSecret);
};

router.get("/google", (req, res, next) => {
  if (!isGoogleOAuthConfigured()) {
    return res.status(503).json({
      message: "Google OAuth is not configured. Please contact the administrator.",
    });
  }
  passport.authenticate("google", { scope: ["profile", "email"] })(req, res, next);
});

router.get(
  "/google/callback",
  (req, res, next) => {
    if (!isGoogleOAuthConfigured()) {
      return res.status(503).json({
        message: "Google OAuth is not configured. Please contact the administrator.",
      });
    }
    passport.authenticate("google", { session: false })(req, res, next);
  },
  (req: any, res) => {
    const token = generateToken(req.user._id.toString(), "user");
    res.redirect(
      `https://daimondrock-ai.com/auth/google/callback?token=${token}&provider=google`
    );
  }
);

// Twitter OAuth
router.get("/twitter", passport.authenticate("twitter"));
router.get(
  "/twitter/callback",
  passport.authenticate("twitter", { session: false }),
  (req: any, res) => {
    const token = generateToken(req.user._id.toString(), "user");
    res.redirect(
      `https://daimondrock-ai.com/auth/google/callback?token=${token}&provider=twitter`
    );
  }
);

// Who am I — **USER ONLY**
router.get("/me", async (req, res) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (!token) return res.status(401).json({ message: "No token provided" });
    const decoded: any = jwt.verify(token, process.env.JWT_SECRET || "secret");
    if (decoded.role !== "user")
      return res.status(401).json({ message: "Invalid token" });

    const user = await User.findById(decoded.id).select("-password");
    return res.json({ user, role: "user" });
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
});

// Change password (user)
router.post(
  "/user/change-password",
  requireAuth,
  async (req: AuthedRequest, res) => {
    try {
      if (!req.auth || req.auth.role !== "user")
        return res.status(403).json({ message: "Forbidden" });

      const { currentPassword, newPassword } = req.body as {
        currentPassword?: string;
        newPassword?: string;
      };

      if (!newPassword)
        return res.status(400).json({ message: "New password is required" });
      if (newPassword.length < 8)
        return res
          .status(400)
          .json({ message: "New password must be at least 8 characters" });

      const user = await User.findById(req.auth.id).select("+password");
      if (!user) return res.status(404).json({ message: "User not found" });

      // if user already has a password, verify current
      if (user.password) {
        if (!currentPassword)
          return res
            .status(400)
            .json({ message: "Current password is required" });

        const ok = await bcrypt.compare(
          currentPassword,
          user.password as string
        );
        if (!ok)
          return res
            .status(400)
            .json({ message: "Current password is incorrect" });

        const same = await bcrypt.compare(newPassword, user.password as string);
        if (same)
          return res.status(400).json({
            message: "New password cannot be the same as current password",
          });
      }

      user.password = newPassword;
      await user.save();
      return res.json({ message: "Password changed successfully" });
    } catch (err: any) {
      return res
        .status(500)
        .json({ message: err.message || "Something went wrong" });
    }
  }
);

export default router;
