// backend/src/config/passport.ts
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as JwtStrategy, ExtractJwt } from "passport-jwt";
import { User } from "../models/User.ts";

// ---- JWT: validate *user* tokens only on this service ----
passport.use(
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: process.env.JWT_SECRET || "secret",
    },
    async (payload, done) => {
      try {
        // This service is for end users; ignore admin tokens
        if (payload?.role !== "user") return done(null, false);

        const user = await User.findById(payload.id);
        if (!user) return done(null, false);

        return done(null, user);
      } catch (err) {
        return done(err as Error, false);
      }
    }
  )
);

// ---- Google OAuth (user) ----
// Only initialize Google OAuth if credentials are provided
const googleClientID = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

if (googleClientID && googleClientSecret) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: googleClientID,
        clientSecret: googleClientSecret,
        callbackURL:
          process.env.GOOGLE_CALLBACK_URL ||
          "http://localhost:5000/api/auth/google/callback",
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          let user = await User.findOne({
            $or: [
              { googleId: profile.id },
              { email: profile.emails?.[0]?.value },
            ],
          });

          if (!user) {
            user = await User.create({
              googleId: profile.id,
              email: profile.emails?.[0]?.value || "",
              firstName: profile.name?.givenName || "",
              lastName: profile.name?.familyName || "",
              profilePicture: profile.photos?.[0]?.value || "",
              isVerified: true,
              authProvider: "google",
              balance: 0,
              tradingBalance: 0,
              createdAt: new Date(),
            });
          } else if (!user.googleId) {
            user.googleId = profile.id;
            await user.save();
          }

          return done(null, user);
        } catch (err) {
          return done(err as Error, undefined);
        }
      }
    )
  );
  console.log("✅ Google OAuth strategy configured");
} else {
  console.warn("⚠️  Google OAuth credentials not found. Google OAuth will be disabled.");
  console.warn("⚠️  Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your .env file to enable Google OAuth.");
}

// ---- session support for OAuth (no admin here) ----
passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await User.findById(id);
    done(null, user || false);
  } catch (err) {
    done(err, false);
  }
});

export default passport;
