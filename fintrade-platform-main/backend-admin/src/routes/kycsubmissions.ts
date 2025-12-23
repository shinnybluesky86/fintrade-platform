import express from "express";
import KycSubmission from "../models/KycSubmission";
import Account from "../models/Account";
import { verifyAdminToken, requireAdminRole } from "../middlewares/auth";

const router = express.Router();

// all KYC routes require auth
router.use(verifyAdminToken);

/**
 * GET /api/kyc/submissions
 * ?q=...&page=&limit=
 * Returns mapping with mongoId + accountId + finalStatus, etc.
 */
router.get(
  "/submissions",
  requireAdminRole(["superadmin", "admin", "worker"]),
  async (req, res) => {
    try {
      const page = Math.max(parseInt((req.query.page as string) || "1", 10), 1);
      const limit = Math.min(
        Math.max(parseInt((req.query.limit as string) || "12", 10), 1),
        100
      );
      const q = (req.query.q as string) || "";

      const match = q
        ? {
            $or: [
              { name: new RegExp(q, "i") },
              { email: new RegExp(q, "i") },
              { accountId: new RegExp(q, "i") },
              { userId: new RegExp(q, "i") },
            ],
          }
        : {};

      const [items, total] = await Promise.all([
        KycSubmission.find(match)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        KycSubmission.countDocuments(match),
      ]);

      res.json({
        page,
        limit,
        total,
        submissions: items.map((s) => ({
          mongoId: s._id.toString(),
          accountId: s.accountId,
          userId: s.userId,
          name: s.name,
          email: s.email,
          items: s.items,
          finalStatus: s.finalStatus,
          decidedAt: s.decidedAt,
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
        })),
      });
    } catch (e: any) {
      res
        .status(500)
        .json({ message: e?.message || "Failed to load submissions" });
    }
  }
);

/** GET /api/kyc/submissions/:id */
router.get(
  "/submissions/:id",
  requireAdminRole(["superadmin", "admin", "worker"]),
  async (req, res) => {
    const sub = await KycSubmission.findById(req.params.id).lean();
    if (!sub) return res.status(404).json({ message: "Not found" });
    res.json({ submission: sub });
  }
);

/**
 * PATCH /api/kyc/submissions/:id/items/:index
 * Body: { status: "Approved"|"Rejected"|"Review"|"Flagged"|"Uploaded"|"Missing" }
 * (per-item update, optional)
 */
router.patch(
  "/submissions/:id/items/:index",
  requireAdminRole(["superadmin", "admin"]),
  async (req, res) => {
    const { status } = req.body || {};
    const allowed = [
      "Uploaded",
      "Approved",
      "Review",
      "Missing",
      "Flagged",
      "Rejected",
    ];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const sub = await KycSubmission.findById(req.params.id);
    if (!sub) return res.status(404).json({ message: "Submission not found" });

    const idx = parseInt(req.params.index, 10);
    if (isNaN(idx) || idx < 0 || idx >= sub.items.length) {
      return res.status(400).json({ message: "Invalid item index" });
    }

    (sub.items[idx] as any).status = status;
    await sub.save();
    res.json({ success: true, submission: sub });
  }
);

/**
 * PATCH /api/kyc/submissions/:id
 * Body: { action: "approve" | "reject" }
 * - Sets finalStatus + decidedAt
 * - Normalizes remaining item statuses
 * - Updates Account.verified (true on approve, false on reject)
 */
router.patch(
  "/submissions/:id",
  requireAdminRole(["superadmin", "admin"]),
  async (req, res) => {
    const { action } = req.body || {};
    if (!["approve", "reject"].includes(action)) {
      return res.status(400).json({ message: "Invalid action" });
    }

    const sub = await KycSubmission.findById(req.params.id);
    if (!sub) return res.status(404).json({ message: "Submission not found" });

    if (sub.finalStatus !== "Pending") {
      return res
        .status(400)
        .json({ message: `Already ${sub.finalStatus.toLowerCase()}` });
    }

    const approve = action === "approve";

    // Normalize undecided item statuses
    sub.items = sub.items.map((it) => {
      if (approve) {
        if (
          it.status === "Uploaded" ||
          it.status === "Review" ||
          it.status === "Missing" ||
          it.status === "Flagged"
        ) {
          return { ...it.toObject(), status: "Approved" as const };
        }
      } else {
        // reject → mark everything rejected
        if (it.status !== "Rejected") {
          return { ...it.toObject(), status: "Rejected" as const };
        }
      }
      return it;
    }) as any;

    sub.finalStatus = approve ? "Approved" : "Rejected";
    sub.decidedAt = new Date();
    await sub.save();

    // Update the live account verification flag
    if (sub.accountId) {
      await Account.findOneAndUpdate(
        { accountId: sub.accountId },
        { verified: approve },
        { new: true }
      );
    }

    res.json({ success: true, submission: sub });
  }
);

export default router;
