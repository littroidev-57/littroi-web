import mongoose from "mongoose";

const jobApplicationSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      default: null
    },
    jobTitle: {
      type: String,
      required: true,
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      default: "",
      trim: true
    },
    portfolioUrl: {
      type: String,
      required: true,
      trim: true
    },
    resumeUrl: {
      type: String,
      default: "",
      trim: true
    },
    experience: {
      type: String,
      default: "",
      trim: true
    },
    coverLetter: {
      type: String,
      default: "",
      trim: true
    },
    status: {
      type: String,
      enum: ["New", "Reviewed", "Shortlisted", "Rejected"],
      default: "New"
    },
    isRead: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

jobApplicationSchema.index({ status: 1, createdAt: -1 });
jobApplicationSchema.index({ jobId: 1, createdAt: -1 });

export const JobApplication = mongoose.model("JobApplication", jobApplicationSchema);
