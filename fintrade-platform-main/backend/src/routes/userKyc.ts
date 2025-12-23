import fs from "fs";
import path from "path";
import express from "express";
import multer from "multer";
import jwt from "jsonwebtoken";
import KycSubmission from "../models/KycSubmission";
import Account from "../models/Account";
import KycDocument from "../models/Kyc";

const router = express.Router();

const uploadDir = path.join(process.cwd(), "uploads", "kyc");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname || "");
    cb(null, unique + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 6 * 1024 * 1024 }, // 6MB
  fileFilter: (_req, file, cb) => {
    if (
      file.mimetype.startsWith("image/") ||
      file.mimetype === "application/pdf"
    )
      return cb(null, true);
    cb(new Error("Only image or PDF files are allowed"));
  },
});

// auth middleware
const auth = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token" });
  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "secret"
    ) as any;
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
};

/**
 * POST /api/user/kyc/submit
 */
router.post("/submit", auth, upload.array("files"), async (req: any, res) => {
  try {
    const { name = "", email = "" } = req.body;
    const userId = req.user.id;

    // fetch ONLY the live account (verified or not)
    const liveAccount = await Account.findOne({ userId, type: "live" }).lean();
    if (!liveAccount) {
      return res
        .status(400)
        .json({ message: "No live account found for this user" });
    }

    const accountId = liveAccount.accountId;

    const itemsMeta: Array<{
      docId: string;
      docName: string;
      selectedType?: string;
    }> = JSON.parse(req.body.items || "[]");
    const files = (req.files || []) as Express.Multer.File[];

    // Fetch the full list of enabled docs
    const docs = await KycDocument.find({ enabled: true }).lean();

    // Validate: required docs must be included
    const missingRequired = docs.filter(
      (d) => d.required && !itemsMeta.find((m) => m.docId === d._id.toString())
    );
    if (missingRequired.length > 0) {
      return res.status(400).json({
        message: `Missing required documents: ${missingRequired
          .map((d) => d.name)
          .join(", ")}`,
      });
    }

    // Only one submission per live account
    const existing = await KycSubmission.findOne({ accountId });
    if (existing) {
      return res
        .status(400)
        .json({ message: "Verification already submitted for this account" });
    }

    // Map docs → Uploaded (if file provided) or Missing (if not uploaded)
    const items = docs.map((doc) => {
      const meta = itemsMeta.find((m) => m.docId === doc._id.toString());
      if (meta) {
        const file = files[itemsMeta.indexOf(meta)];
        if (!file) {
          return {
            docId: doc._id.toString(),
            docName: doc.name,
            selectedType: meta.selectedType || "",
            filePath: "",
            status: "Missing" as const,
          };
        }
        return {
          docId: doc._id.toString(),
          docName: doc.name,
          selectedType: meta.selectedType || "",
          filePath: `/uploads/kyc/${file.filename}`,
          status: "Uploaded" as const,
        };
      } else {
        // not uploaded by user
        return {
          docId: doc._id.toString(),
          docName: doc.name,
          selectedType: "",
          filePath: "",
          status: "Missing" as const,
        };
      }
    });

    const submission = await KycSubmission.create({
      userId,
      accountId,
      name,
      email,
      items,
    });

    res.status(201).json({ success: true, submission });
  } catch (e: any) {
    console.error("KYC submit error:", e);
    res
      .status(500)
      .json({ message: e?.message || "Failed to submit documents" });
  }
});

export default router;
