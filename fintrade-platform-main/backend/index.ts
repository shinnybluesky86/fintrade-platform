import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import mongoose from "mongoose";
import session from "express-session";
import passport from "passport";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import http from "http";
import { Server } from "socket.io";
import { AppError } from './src/utils/errors';
import { geoBlockMiddleware } from "./src/middlewares/geoblock";
// Load environment variables
dotenv.config();

// Check critical environment variables on startup
const ALLTICK_KEY = (process.env.ALLTICK_KEY || "").trim();
if (!ALLTICK_KEY) {
  console.warn("⚠️  WARNING: ALLTICK_KEY is not set in environment variables!");
  console.warn("⚠️  Market data fetching will not work without this key.");
  console.warn("⚠️  Please set ALLTICK_KEY in your .env file.");
} else {
  console.log("✅ ALLTICK_KEY is configured");
}

// (your existing auth + other routers)
import authRoutes from "./src/routes/auth";
import "./src/config/passport";
import marketRoutes from "./src/routes/market";
import accountRoutes from "./src/routes/account";
import geoRoutes from "./src/routes/geo";
import txRoutes from "./src/routes/transactions";
import orderRoutes from "./src/routes/orders";
import usersRoutes from "./src/routes/users";

// user-side KYC routes
import publicKycRoutes from "./src/routes/kyc";
import userKycRoutes from "./src/routes/userKyc";
// import goldTestRoutes from "./src/routes/gold-test"; // REMOVED - file deleted

// API Proxy routes for external projects
import proxySimpleRoutes from "./src/routes/proxy-simple";

// Data Proxy routes (smart caching service)
import dataProxyRoutes from "./src/routes/data-proxy";

// Time series routes
import timeSeriesRoutes from "./src/routes/timeseries";

// Time series data initialization
import { initializeTimeSeriesDataAsync } from "./src/services/timeSeriesInitializer";

// Price WebSocket Services
import { alltickWebSocketService } from './src/services/alltickWebSocket';
import { priceWebSocketService } from './src/services/priceWebSocket';

// Account Status Updater
import { updateAllAccountStatuses } from './src/services/accountStatusUpdater';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const DISABLE_DB = process.env.DISABLE_DB === "true";
let DB_CONNECTED = false;

// Trust proxy (important for WebSocket behind reverse proxy)
if (process.env.TRUST_PROXY === "true" || process.env.NODE_ENV === "production") {
  app.set("trust proxy", true);
  console.log("✅ Trust proxy enabled");
}

// Middleware
app.use(helmet());
app.use(morgan("dev"));

// Geo-blocking middleware (blocks access from specified countries)
app.use(geoBlockMiddleware);

// Parse CORS origins (trim whitespace from each origin)
const corsOrigins = process.env.CORS_ORIGIN?.split(",").map(origin => origin.trim()).filter(Boolean) || ["http://localhost:5173"];

app.use(
  cors({
    origin: corsOrigins,
    credentials: process.env.CORS_CREDENTIALS === "true", // Match env variable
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
        if (process.env.CORS_CREDENTIALS === 'true') {
          res.setHeader('Access-Control-Allow-Credentials', 'true');
        }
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
app.use(express.urlencoded({ extended: true }));

// Session
app.use(
  session({
    secret: process.env.SESSION_SECRET || "your-session-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        "frame-ancestors": [
          "'self'",
          "http://localhost:5173",
          "http://localhost:5002",
        ],
      },
    },
  })
);

app.use(
  "/uploads",
  express.static(path.join(process.cwd(), "uploads"), {
    setHeaders: (res) => {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  })
);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/market", marketRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/geo", geoRoutes);
app.use("/api/transactions", txRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/users", usersRoutes);

// mount the two KYC routers
app.use("/api/kyc/public", publicKycRoutes);
app.use("/api/user/kyc", userKycRoutes);

// gold testing routes - REMOVED (file deleted)
// app.use("/api/gold", goldTestRoutes);

// API Proxy routes for external projects
app.use("/api/proxy", proxySimpleRoutes);

// Data Proxy routes (smart caching - serves cached data to multiple clients)
app.use("/api/data-proxy", dataProxyRoutes);

// Time series routes
app.use("/api/timeseries", timeSeriesRoutes);

// Serve example HTML file for external usage (under /api to bypass React Router)
app.get("/api/example-external-usage.html", (_req, res) => {
  // Try backend directory first, then parent directory
  const backendPath = path.join(process.cwd(), "example-external-usage.html");
  const parentPath = path.join(process.cwd(), "..", "example-external-usage.html");

  // Check which path exists and use it
  if (fs.existsSync(backendPath)) {
    res.sendFile(path.resolve(backendPath));
  } else if (fs.existsSync(parentPath)) {
    res.sendFile(path.resolve(parentPath));
  } else {
    res.status(404).json({
      error: "File not found",
      message: "example-external-usage.html not found. Please upload it to the backend directory."
    });
  }
});

// Static uploads
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// Health check
app.get("/api/health", async (_req, res) => {
  try {
    const dbStatus = DISABLE_DB
      ? "disabled"
      : mongoose.connection.readyState === 1
        ? "connected"
        : "disconnected";
    res.json({
      status: "ok",
      database: dbStatus,
      connected: dbStatus === "connected",
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(500).json({ status: "error", message: "Health check failed" });
  }
});

// Error handler
// app.use(
//   (
//     err: any,
//     _req: express.Request,
//     res: express.Response,
//     _next: express.NextFunction
//   ) => {
//     console.error(err);
//     res.status(err.status || 500).json({
//       message: err.message || "Something went wrong!",
//     });
//   }
// );

// // 404 handler
// app.use((_req, res) => {
//   res.status(404).json({ message: "Route not found" });
// });
app.use(
  (err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({
        error: {
          message: err.message,
          code: err.code,
        },
      });
    }

    // Log unexpected errors
    console.error('Unexpected error:', {
      error: err.message,
      stack: err.stack,
      path: req.path,
      method: req.method,
    });

    res.status(500).json({
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
    });
  }
);

// HTTP server and Socket.IO for price streaming
const server = http.createServer(app);
// Socket.IO initialization with CORS configuration
// Note: Socket.IO cors config uses same corsOrigins parsed from CORS_ORIGIN env var (line 75)
const io = new Server(server, {
  cors: {
    origin: corsOrigins, // Use same parsed origins
    credentials: process.env.CORS_CREDENTIALS === "true", // Match env variable
    methods: ["GET", "POST"],
  },
  transports: ["websocket", "polling"],
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000,
  // Path for reverse proxy support
  path: "/socket.io/",
  // Additional settings for reverse proxy
  allowRequest: (req, callback) => {
    // Allow all requests when behind reverse proxy
    callback(null, true);
  },
  // Handle CORS for WebSocket connections
  connectTimeout: 45000,
});

// Log Socket.IO connection events
io.on("connection", (socket) => {
  console.log(`✅ Socket.IO client connected: ${socket.id}`);

  socket.on("disconnect", (reason) => {
    console.log(`⚠️ Socket.IO client disconnected: ${socket.id}, reason: ${reason}`);
  });

  socket.on("error", (error) => {
    console.error(`❌ Socket.IO error for ${socket.id}:`, error);
  });
});

io.engine.on("connection_error", (err) => {
  console.error("❌ Socket.IO engine connection error:", err);
});

// Initialize Price WebSocket Service
const USE_ALLTICK = process.env.USE_ALLTICK !== 'false';
if (USE_ALLTICK) {
  alltickWebSocketService.initialize(io);
} else {
  priceWebSocketService.initialize(io);
}

// MongoDB
async function connectDB() {
  if (DISABLE_DB) {
    console.warn("MongoDB disabled by DISABLE_DB=true");
    return;
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI || "");
    console.log("✅ Mongo connected:", mongoose.connection.name);
    DB_CONNECTED = true;
  } catch (err) {
    console.error("MongoDB connection error:", err);
    if (process.env.ALLOW_NO_DB === "true") {
      console.warn("Continuing without MongoDB due to ALLOW_NO_DB=true");
      DB_CONNECTED = false;
      return;
    }
    throw err;
  }
}

async function start() {
  await connectDB();
  
  const HOST = process.env.HOST || "0.0.0.0";
  const desiredPort = typeof PORT === "string" ? parseInt(PORT, 10) : PORT;
  
  const listenWithFallback = (startPort: number, attempts = 20) =>
    new Promise<number>((resolve, reject) => {
      let port = startPort;
      let tries = 0;
      const tryListen = () => {
        const onListening = () => {
          server.off("error", onError);
          resolve(port);
        };
        const onError = (err: any) => {
          server.off("listening", onListening);
          if (err && err.code === "EADDRINUSE" && tries < attempts) {
            tries += 1;
            port += 1;
            tryListen();
            return;
          }
          reject(err);
        };
        server.once("listening", onListening);
        server.once("error", onError);
        server.listen(port, HOST);
      };
      tryListen();
    });
  
  const portNumber = await listenWithFallback(desiredPort);
  
  console.log(`🚀 Server running on http://${HOST}:${portNumber}`);
  console.log(`🌐 Socket.IO available at ws://${HOST}:${portNumber}/socket.io/`);
  console.log(`📡 CORS origins: ${corsOrigins.join(", ")}`);
  console.log(`🔐 CORS credentials: ${process.env.CORS_CREDENTIALS === "true"}`);
  console.log("GET  /api/kyc/public/docs");
  console.log("POST /api/user/kyc/submit");
  
  if (!DISABLE_DB && DB_CONNECTED) {
    setInterval(() => {
      updateAllAccountStatuses().catch((error) => {
        console.error("Account status updater error:", error);
      });
    }, 1000);
    console.log("✅ Account status updater started (runs every 1 second for real-time stop-out monitoring)");
  } else {
    console.warn("⏸️ Account status updater disabled (DISABLE_DB=true)");
  }
}

start().catch(console.error);
