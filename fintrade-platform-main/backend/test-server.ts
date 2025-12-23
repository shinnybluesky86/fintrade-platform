import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";

// Import only the routes we need for testing
import marketRoutes from "./src/routes/market";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(morgan("dev"));
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:5173"],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes (without MongoDB-dependent routes)
app.use("/api/market", marketRoutes);

// Health check (without MongoDB)
app.get("/api/health", async (_req, res) => {
  res.json({
    status: "ok",
    service: "market-api-test",
    timestamp: new Date().toISOString(),
    message: "Market API running (MongoDB disabled for testing)"
  });
});

// Error handler
app.use(
  (
    err: any,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error(err);
    res.status(err.status || 500).json({
      message: err.message || "Something went wrong!",
    });
  }
);

// 404
app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Start server without MongoDB
app.listen(PORT, () => {
  console.log(`🚀 Market API Test Server running on http://localhost:${PORT}`);
  console.log("📌 Test endpoints:");
  console.log("   GET  /api/health");
  console.log("   GET  /api/market/fast-prices?symbols=EURUSD,XAUUSD");
});

