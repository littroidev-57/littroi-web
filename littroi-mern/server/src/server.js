import dotenv from "dotenv";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { getJwtSecret } from "./utils/helpers.js";

dotenv.config();

// Fail fast if JWT_SECRET is missing or too weak
getJwtSecret();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
  } catch {
    if (process.env.NODE_ENV === "production") {
      process.exit(1);
    }
  }

  app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`🚀 Littroi API Server Running on Port ${PORT}`);
    console.log(`🌐 Mode: ${process.env.NODE_ENV || "development"}`);
    console.log(`🎯 Health Check: http://localhost:${PORT}/api/health`);
    console.log(`=========================================`);

    // Keep-alive pinger for Render Free Tier (only in production when RENDER_EXTERNAL_URL is active)
    if (process.env.NODE_ENV === "production" || process.env.RENDER_EXTERNAL_URL) {
      const renderUrl = process.env.RENDER_EXTERNAL_URL || "https://littroi-web.onrender.com";
      const PING_INTERVAL = 7 * 60 * 1000;
      console.log(`[Keep-Alive] Initialized. Background ping configured for ${renderUrl}/api/health`);

      setInterval(async () => {
        try {
          const res = await fetch(`${renderUrl}/api/health`);
          if (res.ok) {
            console.log(`[Keep-Alive] Ping successful at ${new Date().toLocaleTimeString()}`);
          }
        } catch (err) {
          console.warn(`[Keep-Alive] Ping notification: ${err.message}`);
        }
      }, PING_INTERVAL);
    }
  });
};

startServer();

// Handle unhandled promise rejections
process.on("unhandledRejection", (err) => {
  console.error(`[Unhandled Error]: ${err?.message || err}`);
});


