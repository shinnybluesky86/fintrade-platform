import express from "express";

const router = express.Router();

router.get("/time", async (_req, res) => {
  try {
    const r = await fetch("https://worldtimeapi.org/api/ip");
    if (!r.ok) throw new Error("Failed to resolve IP timezone");
    const data = await r.json();

    return res.json({
      timezone: data.timezone,
      utc_offset: data.utc_offset,
      abbreviation: data.abbreviation,
    });
  } catch {
    return res.json({
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      utc_offset: null,
      abbreviation: null,
      fallback: true,
    });
  }
});

export default router;
