export const CONFIG = {
  get port() {
    return Number(process.env.PORT || 8081);
  },
  get twelveKey() {
    return process.env.TWELVE_KEY || "";
  },
  get polygonKey() {
    return process.env.POLYGON_KEY || "";
  },
  get alltickKey() {
    return process.env.ALLTICK_KEY || "26d87aee845e06d49a1ffe8a3f8f3e53-c-app";
  },
  fxSpread: 0.0003,
  indexSpread: 3,
};
