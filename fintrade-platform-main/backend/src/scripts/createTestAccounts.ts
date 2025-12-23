import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { User } from "../models/User.js";
import { Admin } from "../../../backend-admin/src/models/Admin.js";

dotenv.config();

const createTestAccounts = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || "");
    console.log("✅ Connected to MongoDB");

    // Passwords will be hashed by the pre-save hooks

    // Create test users
    const testUsers = [
      {
        firstName: "John",
        lastName: "Doe",
        email: "user@fintrade.com",
        phone: "+1234567890",
        password: "user123",
        country: "US",
        balance: 10000,
        tradingBalance: 5000,
        isVerified: true,
        authProvider: "local",
      },
      {
        firstName: "Jane",
        lastName: "Smith",
        email: "jane@fintrade.com",
        phone: "+1234567891",
        password: "user123",
        country: "GB",
        balance: 25000,
        tradingBalance: 12500,
        isVerified: true,
        authProvider: "local",
      },
      {
        firstName: "Demo",
        lastName: "User",
        email: "demo@fintrade.com",
        phone: "+1234567892",
        password: "demo123",
        country: "US",
        balance: 50000,
        tradingBalance: 25000,
        isVerified: true,
        authProvider: "local",
      },
    ];

    // Create test admins
    const testAdmins = [
      {
        username: "superadmin",
        email: "super@fintrade.com",
        password: "super123",
        role: "superadmin",
        name: "Super Admin",
      },
      {
        username: "admin",
        email: "admin@fintrade.com",
        password: "admin123",
        role: "admin",
        name: "Admin User",
      },
      {
        username: "worker",
        email: "worker@fintrade.com",
        password: "admin123",
        role: "worker",
        name: "Worker User",
      },
    ];

    // Clear existing test accounts
    await User.deleteMany({ email: { $in: testUsers.map((u) => u.email) } });
    await Admin.deleteMany({ email: { $in: testAdmins.map((a) => a.email) } });

    // Create users
    for (const userData of testUsers) {
      const user = await User.create(userData);
      console.log(`✅ Created user: ${user.email}`);
    }

    // Create admins
    for (const adminData of testAdmins) {
      const admin = await Admin.create(adminData);
      console.log(`✅ Created ${admin.role}: ${admin.email}`);
    }

    console.log("\n📝 Test Accounts Created:");
    console.log("\n👤 Users:");
    console.log("   Email: user@fintrade.com | Password: user123");
    console.log("   Email: jane@fintrade.com | Password: user123");
    console.log("   Email: demo@fintrade.com | Password: demo123");
    console.log("\n👔 Admins:");
    console.log(
      "   Email: super@fintrade.com | Password: super123 (Superadmin)"
    );
    console.log("   Email: admin@fintrade.com | Password: admin123 (Admin)");
    console.log("   Email: worker@fintrade.com | Password: admin123 (Worker)");

    await mongoose.connection.close();
    console.log("\n✅ Database connection closed");
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
};

createTestAccounts();
