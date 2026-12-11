import { Router } from "express";
import { scanWebsite } from "../services/scanner.js";

const router = Router();

router.post("/", async (req, res) => {
  try {
    const { url } = req.body || {};
    if (typeof url !== "string" || !url.trim()) {
      return res.status(400).json({ error: "Please provide a website URL." });
    }
    const result = await scanWebsite(url.trim());
    res.json(result);
  } catch (error) {
    console.error("Scan error:", error.message);
    const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
    res.status(statusCode).json({ error: error.message || "The website could not be scanned." });
  }
});

export default router;