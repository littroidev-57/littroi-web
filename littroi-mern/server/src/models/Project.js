import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, default: "Showcase Video" },
    client: { type: String, default: "Littroi Client" },
    category: {
      type: String,
      enum: ["our-projects", "podcast-clips", "short-form", "saas-video", "podcast", "short-form-content"],
      default: "our-projects"
    },
    categoryLabel: { type: String, default: "Our Projects" },
    youtubeId: { type: String },
    videoUrl: { type: String, required: true },
    thumbnail: { type: String },
    aspectRatio: { type: String, default: "16/9" },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

projectSchema.index({ isActive: 1, category: 1, order: 1, createdAt: -1 });
projectSchema.index({ isActive: 1, featured: 1, order: 1 });

export const Project = mongoose.model("Project", projectSchema);
