import express from "express";
import KycDocument from "../models/Kyc";
import {
  verifyAdminToken,
  requireAdminRole,
  type AuthedAdminRequest,
} from "../middlewares/auth";

const router = express.Router();

/**
 * PUBLIC
 * GET /api/kyc/public/docs
 */
router.get("/public/docs", async (_req, res) => {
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

// ---------- admin protected below ----------
router.use(verifyAdminToken);

/** GET /api/kyc/docs (list) */
router.get(
  "/docs",
  requireAdminRole(["superadmin", "admin", "worker"]),
  async (_req, res) => {
    try {
      const docs = await KycDocument.find()
        .sort({ order: 1, createdAt: 1 })
        .lean();
      res.json({ documents: docs });
    } catch (e: any) {
      res
        .status(500)
        .json({ message: e?.message || "Failed to fetch documents" });
    }
  }
);

/** POST /api/kyc/docs (create) */
router.post(
  "/docs",
  requireAdminRole(["superadmin", "admin"]),
  async (req: AuthedAdminRequest, res) => {
    try {
      const { name, documentTypes, required } = req.body || {};
      if (!name?.trim())
        return res.status(400).json({ message: "Document name is required" });

      const doc = await KycDocument.create({
        name: name.trim(),
        documentTypes: Array.isArray(documentTypes) ? documentTypes : [],
        required: !!required,
        enabled: true,
      });

      res.status(201).json({ success: true, document: doc });
    } catch (e: any) {
      res
        .status(500)
        .json({ message: e?.message || "Failed to create document" });
    }
  }
);

/** PATCH /api/kyc/docs/:id (update) */
router.patch(
  "/docs/:id",
  requireAdminRole(["superadmin", "admin"]),
  async (req, res) => {
    try {
      const allowed = [
        "name",
        "documentTypes",
        "required",
        "enabled",
        "order",
      ] as const;
      const upd: Record<string, unknown> = {};

      for (const k of allowed) {
        if (k in req.body) {
          if (k === "documentTypes" && !Array.isArray(req.body[k])) continue;
          upd[k] = (req.body as any)[k];
        }
      }

      const doc = await KycDocument.findByIdAndUpdate(req.params.id, upd, {
        new: true,
        runValidators: true,
      });
      if (!doc) return res.status(404).json({ message: "Document not found" });

      res.json({ success: true, document: doc });
    } catch (e: any) {
      res
        .status(500)
        .json({ message: e?.message || "Failed to update document" });
    }
  }
);

/** DELETE /api/kyc/docs/:id (delete) */
router.delete(
  "/docs/:id",
  requireAdminRole(["superadmin", "admin"]),
  async (req, res) => {
    try {
      const doc = await KycDocument.findByIdAndDelete(req.params.id);
      if (!doc) return res.status(404).json({ message: "Document not found" });
      res.json({ success: true });
    } catch (e: any) {
      res
        .status(500)
        .json({ message: e?.message || "Failed to delete document" });
    }
  }
);

export default router;
