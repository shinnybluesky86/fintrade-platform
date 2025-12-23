import mongoose, { Schema, type Document, type Model } from "mongoose";

export type KycItemStatus =
  | "Uploaded"
  | "Approved"
  | "Review"
  | "Missing"
  | "Flagged"
  | "Rejected";

export type FinalStatus = "Pending" | "Approved" | "Rejected";

export interface IKycItem {
  docId: Schema.Types.ObjectId;
  docName: string;
  selectedType?: string;
  filePath?: string | null; // ✅ optional
  status: KycItemStatus;
}

export interface IKycSubmission extends Document {
  userId: string;
  accountId: string; // live account id (required)
  name?: string;
  email?: string;
  items: IKycItem[];
  finalStatus: FinalStatus; // overall decision
  decidedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const itemSchema = new Schema<IKycItem>(
  {
    docId: { type: Schema.Types.ObjectId, required: true },
    docName: { type: String, required: true },
    selectedType: { type: String, default: "" },
    filePath: {
      type: String,
      required: false, // ✅ not mandatory
      default: null, // ✅ explicit null when missing
    },
    status: {
      type: String,
      enum: [
        "Uploaded",
        "Approved",
        "Review",
        "Missing",
        "Flagged",
        "Rejected",
      ],
      default: "Missing", // ✅ missing is the safe default
    },
  },
  { _id: false }
);

const submissionSchema = new Schema<IKycSubmission>(
  {
    userId: { type: String, required: true },
    accountId: { type: String, required: true },
    name: { type: String, default: "" },
    email: { type: String, default: "" },
    items: { type: [itemSchema], default: [] },
    finalStatus: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
      index: true,
    },
    decidedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "kycsubmissions" }
);

const KycSubmission: Model<IKycSubmission> =
  mongoose.models.KycSubmission ||
  mongoose.model<IKycSubmission>("KycSubmission", submissionSchema);

export default KycSubmission;
