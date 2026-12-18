/**
 * Littroi Admin Seeder
 * Creates a real admin user in MongoDB so the Admin panel
 * can authenticate with a proper JWT token.
 * 
 * Run: node seed-admin.js
 */
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/littroi_db";
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || "admin@littroi.com";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;

if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
  console.error("❌ Please set SEED_ADMIN_PASSWORD (min 8 chars) before running seed-admin.js");
  process.exit(1);
}

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true, lowercase: true },
  password: String,
  role: { type: String, default: "admin" }
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

async function seedAdmin() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB:", MONGO_URI);

    const existing = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
    if (existing) {
      console.log("⚠️  Admin user already exists:", existing.email);
      console.log("   Role:", existing.role);
      console.log("   ID:", existing._id.toString());
      process.exit(0);
    }

    const hashed = await bcrypt.hash(ADMIN_PASSWORD, 12);
    const admin = await User.create({
      name: "Littroi Studio Admin",
      email: ADMIN_EMAIL.toLowerCase(),
      password: hashed,
      role: "admin"
    });

    console.log("🎉 Admin user created successfully!");
    console.log("   Name:", admin.name);
    console.log("   Email:", admin.email);
    console.log("   Role:", admin.role);
    console.log("   ID:", admin._id.toString());

    process.exit(0);
  } catch (err) {
    console.error("❌ Seeder failed:", err.message);
    process.exit(1);
  }
}

seedAdmin();
