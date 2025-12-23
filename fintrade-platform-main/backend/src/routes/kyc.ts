import express from "express";
import KycDocument from "../models/Kyc";

const router = express.Router();

/**
 * GET /api/kyc/public/docs
 * Returns enabled KYC documents (name, documentTypes, required, enabled, order)
 */
router.get("/docs", async (_req, res) => {
  try {
    const docs = await KycDocument.find({ enabled: true })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    res.json({
      documents: docs.map((d) => ({
        _id: d._id,
        name: d.name,
        documentTypes: d.documentTypes || [],
        required: !!d.required,
        enabled: !!d.enabled,
        order: d.order || 0,
      })),
    });
  } catch (e: any) {
    res
      .status(500)
      .json({ message: e?.message || "Failed to fetch documents" });
  }
});

export default router;
