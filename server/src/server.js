import "dotenv/config";
import express from "express";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import scanRouter from "./routes/scan.js";
import { explainIssue } from "./services/ai.js";

const app = express();
const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  process.env.CLIENT_ORIGIN
].filter(Boolean));

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  }
}));
app.use(express.json({ limit: "32kb" }));

const scanLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Scan limit reached. Please try again in a few minutes." }
});
const explanationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Explanation limit reached. Please try again in a few minutes." }
});

app.get("/", (_req, res) => res.send("AccessLens AI API is running."));
app.get("/api/health", (_req, res) => res.json({ success: true, service: "AccessLens AI API" }));
app.use("/api/scan", scanLimiter, scanRouter);

app.post("/api/ai/explain", explanationLimiter, async (req, res) => {
  try {
    const { issue } = req.body || {};
    if (!issue || typeof issue !== "object" || Array.isArray(issue)) {
      return res.status(400).json({ error: "A valid issue is required." });
    }
    const explanation = await explainIssue(issue);
    res.json({ explanation });
  } catch (error) {
    console.error("AI explanation error:", error.message);
    res.status(500).json({ error: error.message || "Could not create an explanation." });
  }
});

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status === 413 ? 413 : error instanceof SyntaxError ? 400 : 500;
  console.error("API request error:", error.message);
  res.status(status).json({
    error: status === 413
      ? "Request body is too large."
      : status === 400
        ? "Request body must contain valid JSON."
        : "An unexpected server error occurred."
  });
});

const port = Number(process.env.PORT) || 5000;
const server = app.listen(port, () => console.log(`AccessLens AI server running on port ${port}`));

server.on("error", async (error) => {
  if (error.code !== "EADDRINUSE") {
    console.error("AccessLens AI server failed to start:", error.message);
    process.exitCode = 1;
    return;
  }

  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/health`, {
      signal: AbortSignal.timeout(1500)
    });
    const health = await response.json();
    if (response.ok && health.success === true && health.service === "AccessLens AI API") {
      console.log(`AccessLens AI API is already running on port ${port}; reusing it.`);
      process.exit(0);
    }
  } catch (probeError) {
    console.error(`Could not verify the service on port ${port}:`, probeError.message);
  }

  console.error(`Port ${port} is already in use by another service. Set PORT to an available port.`);
  process.exitCode = 1;
});