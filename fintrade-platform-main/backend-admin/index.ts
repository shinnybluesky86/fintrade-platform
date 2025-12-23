import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { geoBlockMiddleware } from "./src/middlewares/geoblock";

import authRoutes from "./src/routes/auth.ts";
import financeRoutes from "./src/routes/finance.ts";
import kycRoutes from "./src/routes/kyc";
import kycSubRoutes from "./src/routes/kycsubmissions";
import activeUsersRoutes from "./src/routes/activeusers";
import clientroutes from "./src/routes/client";
import permissionsRoutes from "./src/routes/permissions";
import ordersRoutes from "./src/routes/orders";
import symbolsRoutes from "./src/routes/symbols";

import { seedAdmins } from "./src/seeds/seedAdmins.ts";

dotenv.config();
const app = express();

app.use(helmet());
app.use(morgan("dev"));

// Geo-blocking middleware (blocks access from specified countries)
app.use(geoBlockMiddleware);

// Parse CORS origins (trim whitespace from each origin)
const corsOrigins = process.env.CORS_ORIGIN?.split(",").map(origin => origin.trim()).filter(Boolean) || ["http://localhost:5173"];

app.use(
  cors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    maxAge: 86400, // 24 hours
  })
);

// Additional CORS/CORP header augmentation for browser requests
// This middleware ensures proper headers for cross-origin responses to prevent ERR_BLOCKED_BY_RESPONSE.NotSameOrigin
app.use((req, res, next) => {
  try {
    const origin = req.headers.origin;
    
    // Only augment headers for browser requests (those with Origin header)
    if (origin) {
      // Check if origin is in allowed list
      const isAllowed = corsOrigins.includes('*') || corsOrigins.includes(origin);
      
      if (isAllowed) {
        // Echo back the origin (required for credentials and more explicit than wildcard)
        res.setHeader('Access-Control-Allow-Origin', origin);
        // Add Vary header to indicate response varies by Origin
        res.setHeader('Vary', 'Origin');
        // Set credentials header if configured
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        // Set CORP header to allow cross-origin resource sharing
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      } else {
        // Debug logging for non-production when origin not allowed
        if (process.env.NODE_ENV !== 'production') {
          console.log(`⚠️  CORS: Origin not allowed: ${origin}. Allowed origins: ${corsOrigins.join(', ')}`);
        }
      }
    }
  } catch (error) {
    // Fail-safe: log error but don't break request handling
    console.error('Error in CORS header middleware:', error);
  }
  next();
});

app.use(express.json());

// Health
app.get("/health", (_req, res) => res.json({ ok: true, service: "admin-api" }));

// PUBLIC auth routes (login must NOT be protected)
app.use("/api/auth", authRoutes);

// PROTECTED finance routes (they enforce requireAdmin internally)
app.use("/api/finance", financeRoutes);
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.use("/api/kyc", kycRoutes); // public + admin CRUD under this base
app.use("/api/kyc", kycSubRoutes);
app.use("/api/admin", activeUsersRoutes);
app.use("/api/admin", clientroutes);
app.use("/api/admin", permissionsRoutes);
app.use("/api/admin", ordersRoutes);
app.use("/api/admin", symbolsRoutes);
// 404
app.use((_req, res) => res.status(404).json({ message: "Route not found" }));

async function start() {
  const MONGODB_URI = process.env.MONGODB_URI;
  
  if (!MONGODB_URI) {
    console.error("❌ MONGODB_URI environment variable is not set!");
    console.error("Please set MONGODB_URI in your .env file");
    process.exit(1);
  }

  try {
    // Connect to MongoDB with better error handling and options
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000, // 10 seconds timeout
      socketTimeoutMS: 45000, // 45 seconds socket timeout
      connectTimeoutMS: 10000, // 10 seconds connection timeout
      retryWrites: true,
      retryReads: true,
    });
    
    console.log("✅ Admin Mongo connected:", mongoose.connection.name);
    console.log("📊 Database:", mongoose.connection.db?.databaseName);

    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected');
    });

    // ✅ seed superadmin, admin, and worker (idempotent)
    await seedAdmins();

    const PORT = Number(process.env.PORT || 5002);
    app.listen(PORT, () => {
      console.log(`🚀 Admin API on http://localhost:${PORT}`);
      console.log("📌 Public:  POST /api/auth/login");
      console.log("📌 Private: GET  /api/auth/me");
      console.log("📌 Private: GET  /api/finance/transactions");
      console.log("📌 Private: PATCH /api/finance/transactions/:id/approve");
      console.log("📌 Private: PATCH /api/finance/transactions/:id/reject");
      console.log("📌 Private: GET  /api/admin/symbols");
      console.log("📌 Private: POST /api/admin/symbols");
      console.log("📌 Private: PUT  /api/admin/symbols/:id");
      console.log("📌 Private: DELETE /api/admin/symbols/:id");
    });
  } catch (error: any) {
    console.error("❌ Failed to start admin server:", error.message);
    
    if (error.name === 'MongooseServerSelectionError' || error.name === 'MongoServerSelectionError') {
      console.error("\n🔧 MongoDB Connection Troubleshooting:");
      console.error("1. Check your MongoDB Atlas IP whitelist:");
      console.error("   - Go to: https://cloud.mongodb.com/");
      console.error("   - Navigate to: Network Access → IP Access List");
      console.error("   - Add your current IP address (or 0.0.0.0/0 for all IPs - less secure)");
      console.error("\n2. Verify your MONGODB_URI in .env file:");
      console.error("   - Format: mongodb+srv://username:password@cluster.mongodb.net/database");
      console.error("   - Make sure username and password are URL-encoded if they contain special characters");
      console.error("\n3. Check your MongoDB Atlas cluster status:");
      console.error("   - Ensure the cluster is running and not paused");
      console.error("\n4. Verify network connectivity:");
      console.error("   - Check if you can reach MongoDB Atlas from your network");
      console.error("   - Some corporate networks block MongoDB connections");
    }
    
    process.exit(1);
  }
}

start().catch((error) => {
  console.error("❌ Unhandled error:", error);
  process.exit(1);
});
