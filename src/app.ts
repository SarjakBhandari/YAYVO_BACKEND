import express from "express";
import { Readable } from "node:stream";
import { CORS_DOMAIN_FIRST, CORS_DOMAIN_SECOND, CORS_DOMAIN_THIRD } from "./config";
import authRoutes from "./routes/auth.route";
import consumerRoutes from "./routes/consumer.route";
import retailerRoutes from "./routes/retailer.route";
import adminRoutes from "./routes/admin.routes";
import productRouter from "./routes/product.routes";
import reviewRoutes from "./routes/review.routes";
import collectionRoutes from "./routes/collection.routes";
import cors from "cors";
import path from "path";
import rateLimit from "express-rate-limit";
import { connectDatabase } from "./database/mongodb";
import { downloadFromGoogleDrive } from "./services/googleDrive.service";
import { downloadFromSupabase } from "./services/supabaseStorage.service";
import { safeErrorMessage } from "./utils/logging";

const app = express();
app.use(express.json());
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  next();
});

function streamImageResponse(
  upstream: globalThis.Response,
  res: express.Response,
  next: express.NextFunction,
  contentType: string,
  disposition = "inline",
) {
  if (!upstream.body) {
    return next(new Error("Image provider returned an empty response"));
  }

  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Disposition", disposition);
  res.setHeader("Cache-Control", "public, max-age=3600");

  const stream = Readable.fromWeb(
    upstream.body as import("node:stream/web").ReadableStream,
  );
  stream.once("error", (error) => {
    if (res.headersSent) res.destroy(error);
    else next(error);
  });
  stream.pipe(res);
}

const allowedOrigins = [CORS_DOMAIN_FIRST, CORS_DOMAIN_SECOND, CORS_DOMAIN_THIRD];
const corsOptions = {
  origin: function (origin: any, callback: any) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      return callback(null, true);
    } else {
      return callback(new Error("CORS policy: Origin not allowed"), false);
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  optionsSuccessStatus: 204,
};
app.use(cors(corsOptions));

if (process.env.CLOUDFLARE_WORKER === "true") {
  app.get("/uploads/drive/:fileId", async (req, res, next) => {
    try {
      const response = await downloadFromGoogleDrive(req.params.fileId);
      const contentType = response.headers.get("content-type")?.split(";")[0].toLowerCase();
      const safeImageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);
      if (!contentType || !safeImageTypes.has(contentType)) {
        return streamImageResponse(response, res, next, "application/octet-stream", "attachment");
      }
      return streamImageResponse(response, res, next, contentType);
    } catch (error) {
      next(error);
    }
  });

  app.get("/uploads/supabase/:objectName", async (req, res, next) => {
    try {
      const response = await downloadFromSupabase(req.params.objectName);
      return streamImageResponse(response, res, next, "image/webp");
    } catch (error) {
      next(error);
    }
  });
}

app.use(async (_req, _res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

if (process.env.CLOUDFLARE_WORKER !== "true") {
  app.use(
    "/uploads",
    express.static(path.join(__dirname, "../uploads"), {
      setHeaders: (res, filePath) => {
        if (/\.(?:html?|svg|xhtml|xml)$/i.test(filePath)) {
          res.setHeader("Content-Type", "application/octet-stream");
          res.setHeader("Content-Disposition", "attachment");
        }
      },
    }),
  );
}

// // --- Rate Limiter Setup ---
// const limiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 5000, // limit each IP to 100 requests per windowMs
//   message: {
//     success: false,
//     message: "Too many requests from this IP, please try again later.",
//   },
//   standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
//   legacyHeaders: false,  // Disable the `X-RateLimit-*` headers
// });

// // Apply rate limiter globally
// app.use(limiter);

// --- Routes ---
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/consumers", consumerRoutes);
app.use("/api/retailers", retailerRoutes);
app.use("/api/products", productRouter);
app.use("/api/reviews", reviewRoutes);
app.use("/api/collections", collectionRoutes);

// --- Error Handler ---
app.use(
  (
    err: any,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    const status = err.statusCode ?? (err.code === "LIMIT_FILE_SIZE" ? 413 : 500);
    console.error("API request failed:", safeErrorMessage(err));
    res.status(status).json({
      success: false,
      message: status >= 500 ? "Internal server error" : err.message || "Internal server error",
    });
  },
);

export default app;
