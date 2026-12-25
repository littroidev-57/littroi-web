import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";

import { apiLimiter } from "./middleware/rateLimiter.js";
import { errorHandler } from "./middleware/errorHandler.js";

import authRoutes from "./routes/auth.js";
import servicesRoutes from "./routes/services.js";
import projectsRoutes from "./routes/projects.js";
import caseStudiesRoutes from "./routes/caseStudies.js";
import blogRoutes from "./routes/blog.js";
import jobsRoutes from "./routes/jobs.js";
import testimonialsRoutes from "./routes/testimonials.js";
import contactRoutes from "./routes/contact.js";
import uploadRoutes from "./routes/upload.js";
import jobApplicationsRoutes from "./routes/jobApplications.js";

dotenv.config();

const app = express();

// Trust first reverse proxy (Render / Vercel / Nginx) so rate limiting uses the real client IP
app.set("trust proxy", 1);

// Disable X-Powered-By header to obscure server technology stack
app.disable("x-powered-by");

// Security Headers
app.use(helmet({ crossOriginResourcePolicy: false }));

// CORS Config — Production domains, Littroi Vercel previews, and local development
const allowedOrigins = [
  process.env.CLIENT_URL,
  "https://littroi.com",
  "https://www.littroi.com",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "http://localhost:3000",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "http://127.0.0.1:5175"
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    if (process.env.NODE_ENV !== "production") {
      if (
        /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(
          origin
        )
      ) {
        return callback(null, true);
      }
      if (process.env.NODE_ENV === "development") {
        return callback(null, true);
      }
    }
    try {
      const parsed = new URL(origin);
      if (parsed.protocol === "https:" && /^littroi(?:-[a-z0-9-]+)*\.vercel\.app$/i.test(parsed.hostname)) {
        return callback(null, true);
      }
    } catch {}
    return callback(new Error("CORS policy violation: origin not permitted"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));


// Logging
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Health check (Exempt from rate limiting for keep-alive pings)
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "Littroi API",
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    version: "1.0.0"
  });
});

// Legacy WordPress Sitemaps & Feeds redirect
app.get(["/wp-sitemap.xml", "/wp-sitemap*"], (req, res) => {
  res.redirect(301, "https://www.littroi.com/sitemap.xml");
});

// Request Parsers, Cookies & Rate Limiter
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(cookieParser());
app.use("/api/", apiLimiter);


// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/services", servicesRoutes);
app.use("/api/projects", projectsRoutes);
app.use("/api/case-studies", caseStudiesRoutes);
app.use("/api/blog", blogRoutes);
app.use("/api/jobs", jobsRoutes);
app.use("/api/testimonials", testimonialsRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/job-applications", jobApplicationsRoutes);

// Error Handling Middleware
app.use(errorHandler);

export default app;
