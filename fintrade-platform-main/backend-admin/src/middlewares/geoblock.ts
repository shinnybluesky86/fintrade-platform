import { Request, Response, NextFunction } from "express";
import axios from "axios";

/**
 * Geo-blocking middleware for admin backend
 * Blocks access from specified countries based on IP geolocation
 */
export const geoBlockMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Only apply geo-blocking if BLOCKED_COUNTRIES is explicitly set
    // Default: empty (no countries blocked) for better accessibility
    const blockedCountriesEnv = (process.env.BLOCKED_COUNTRIES || "").trim();
    
    // If no countries are configured to be blocked, skip geo-blocking
    if (!blockedCountriesEnv) {
      return next();
    }
    
    const blockedCountries = blockedCountriesEnv
      .split(",")
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean);

    // Get client IP from headers (handles proxies like Nginx, Cloudflare)
    const clientIP =
      (req.headers["cf-connecting-ip"] as string) ||
      (req.headers["x-forwarded-for"] as string)?.split(",")[0].trim() ||
      (req.headers["x-real-ip"] as string) ||
      req.socket.remoteAddress ||
      "127.0.0.1";

    // Skip localhost
    if (
      clientIP === "127.0.0.1" ||
      clientIP === "::1" ||
      clientIP?.startsWith("192.168.") ||
      clientIP?.startsWith("10.")
    ) {
      return next();
    }

    // Fetch geolocation data
    try {
      const geoResponse = await axios.get(
        `https://ipapi.co/${clientIP}/json/`,
        { timeout: 5000 }
      );

      const countryCode = geoResponse.data.country_code?.toUpperCase();

      if (countryCode && blockedCountries.includes(countryCode)) {
        console.log(
          `[GEO-BLOCK-ADMIN] Access denied from ${countryCode} (${clientIP})`
        );
        return res.status(403).json({
          message: "Access from your country is not permitted",
          status: 403,
        });
      }
    } catch (geoError) {
      // Log geo lookup error but don't block (fail-open approach)
      console.warn(
        `[GEO-BLOCK-ADMIN] Could not determine country for ${clientIP}:`,
        (geoError as any).message
      );
    }

    next();
  } catch (err) {
    console.error("[GEO-BLOCK-ADMIN] Middleware error:", err);
    next(); // Don't block on middleware error
  }
};
