import { chromium } from "playwright";
import axe from "axe-core";
import { isIP } from "node:net";

class ScanError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = "ScanError";
    this.statusCode = statusCode;
  }
}

function isPrivateIPv4(host) {
  const parts = host.split(".").map(Number);
  if (parts.length !== 4 || parts.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  return parts[0] === 10 ||
    parts[0] === 127 ||
    (parts[0] === 169 && parts[1] === 254) ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168) ||
    parts[0] === 0;
}

function validatePublicUrl(input) {
  let parsed;
  try { parsed = new URL(input); } catch { throw new ScanError("Enter a valid URL, such as https://example.com.", 400); }
  if (!["http:", "https:"].includes(parsed.protocol)) throw new ScanError("Only HTTP and HTTPS URLs are supported.", 400);
  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host === "::1" || host === "[::1]") {
    throw new ScanError("Localhost addresses cannot be scanned.", 400);
  }
  if (isIP(host) === 4 && isPrivateIPv4(host)) throw new ScanError("Private network addresses cannot be scanned.", 400);
  if (host.endsWith(".local") || host.endsWith(".internal")) throw new ScanError("Local network hostnames cannot be scanned.", 400);
  return parsed.toString();
}

function getNavigationErrorMessage(error) {
  const message = error.message || "";
  if (message.includes("ERR_NAME_NOT_RESOLVED")) {
    return "The website domain could not be found. Check the URL spelling or its DNS settings.";
  }
  if (message.includes("ERR_CONNECTION_REFUSED")) {
    return "The website refused the connection. It may be unavailable or block automated access.";
  }
  if (message.includes("ERR_CERT") || message.includes("SSL")) {
    return "The website's security certificate could not be verified.";
  }
  if (message.includes("ERR_TUNNEL_CONNECTION_FAILED")) {
    return "The website could not be reached through the current network connection.";
  }
  return "Could not fetch the live site. Confirm the URL is public and reachable; some sites block automated browsers.";
}

export async function scanWebsite(input) {
  const url = validatePublicUrl(input);
  const started = Date.now();
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
    let response;
    try {
      response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
    } catch (error) {
      if (error.name === "TimeoutError") {
        throw new ScanError("The live site took too long to respond. Try another public URL.", 504);
      }
      console.error("Live page navigation failed:", error.message);
      throw new ScanError(getNavigationErrorMessage(error), 502);
    }
    if (!response) throw new ScanError("The live site did not return a page response.", 502);
    if (response.status() >= 400) {
      throw new ScanError(`The live site responded with HTTP ${response.status()}. It may be unavailable or block automated scans.`, 502);
    }
    await page.addScriptTag({ content: axe.source });
    const results = await page.evaluate(async () => {
      return await window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]
        }
      });
    });

    const issues = results.violations.map(v => ({
      id: v.id,
      impact: v.impact || "moderate",
      help: v.help,
      description: v.description,
      helpUrl: v.helpUrl,
      nodes: v.nodes.length,
      elements: v.nodes.slice(0, 5).map(node => ({
        target: node.target,
        html: node.html.slice(0, 500),
        failureSummary: node.failureSummary || ""
      }))
    }));

    return {
      success: true,
      url,
      scannedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
      issueCount: issues.length,
      issues
    };
  } catch (error) {
    if (error instanceof ScanError) throw error;
    if (error.message?.includes("Executable doesn't exist")) {
      throw new ScanError("Playwright browser is missing. Run: npm run install:browsers", 503);
    }
    console.error("Accessibility scan failed:", error.message);
    throw new ScanError("Could not complete the accessibility scan. The page may block automated checks; try another public URL.", 502);
  } finally {
    if (browser) await browser.close();
  }
}