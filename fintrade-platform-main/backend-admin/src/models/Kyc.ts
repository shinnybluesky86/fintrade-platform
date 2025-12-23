import mongoose, { Schema, Model, Document } from "mongoose";

export interface IKycDocument extends Document {
  name: string;
  documentTypes: string[];
  required: boolean;
  enabled: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const kycSchema = new Schema<IKycDocument>(
  {
    name: { type: String, required: true, trim: true },
    documentTypes: {
      type: [String],
      default: [],
      set: (arr: string[]) =>
        Array.from(
          new Set(
            (arr || [])
              .map((s) => (typeof s === "string" ? s.trim() : ""))
              .filter(Boolean)
          )
        ),
    },
    required: { type: Boolean, default: true },
    enabled: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0, index: true },
  },
  { timestamps: true, collection: "kycdocuments" }
);

const KycDocument: Model<IKycDocument> =
  mongoose.models.KycDocument ||
  mongoose.model<IKycDocument>("KycDocument", kycSchema);

export default KycDocument;
