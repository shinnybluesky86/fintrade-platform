import express from "express";
import User from "../models/User";

const router = express.Router();

/**
 * GET /api/users
 * Returns all users with optional filtering
 * Used by admin backend to fetch user data
 */
router.get("/", async (req, res) => {
  try {
    const {
      search,
      searchBy,
      country,
      status,
      agent,
      signupDateFrom,
      signupDateTo,
      page = "1",
      pageSize = "50",
    } = req.query as any;

    const pageNum = parseInt(page) || 1;
    const pageSizeNum = parseInt(pageSize) || 50;
    const skip = (pageNum - 1) * pageSizeNum;

    // Build filter
    const filter: any = {};

    if (search && searchBy) {
      const regex = new RegExp(search, "i");
      switch (searchBy) {
        case "email":
          filter.email = regex;
          break;
        case "phone":
          filter.phone = regex;
          break;
        case "name":
          filter.$or = [{ firstName: regex }, { lastName: regex }];
          break;
      }
    }

    if (country) filter.country = country;
    if (status) filter.status = status;
    if (agent) filter.agent = agent;

    // Date range filter
    if (signupDateFrom || signupDateTo) {
      filter.createdAt = {};
      if (signupDateFrom) {
        filter.createdAt.$gte = new Date(signupDateFrom);
      }
      if (signupDateTo) {
        const toDate = new Date(signupDateTo);
        toDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = toDate;
      }
    }

    // Fetch users
    const users = await User.find(filter)
      .select(
        "firstName lastName email phone country agent salesStatus createdAt _id"
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSizeNum)
      .lean();

    // Get total count
    const total = await User.countDocuments(filter);

    res.json({
      success: true,
      users: users.map((u: any) => ({
        _id: u._id,
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        phone: u.phone,
        country: u.country,
        agent: u.agent || "No Agent",
        salesStatus: u.salesStatus || "NEW",
        createdAt: u.createdAt,
      })),
      total,
      page: pageNum,
      pageSize: pageSizeNum,
    });
  } catch (err: any) {
    console.error("Fetch users error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

/**
 * GET /api/users/:id
 * Get a single user by ID
 */
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).lean();

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      success: true,
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      country: user.country,
      agent: user.agent || "No Agent",
      salesStatus: user.salesStatus || "NEW",
      createdAt: user.createdAt,
      accountType: user.accountType,
      balance: user.balance,
      demoBalance: user.demoBalance,
      totalDeposit: user.totalDeposit,
      totalWithdraw: user.totalWithdraw,
      isVerified: user.isVerified,
      kycStatus: user.kycStatus,
    });
  } catch (err: any) {
    console.error("Fetch user error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

export default router;
