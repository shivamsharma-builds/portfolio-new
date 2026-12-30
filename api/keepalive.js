
import { dbQuery } from "../server/lib/db.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      error: "Method not allowed.",
    });
  }

  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return res.status(500).json({
      error: "Keep-alive is not configured.",
    });
  }

  if (req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({
      error: "Unauthorized.",
    });
  }

  try {
    await dbQuery("SELECT 1");

    return res.status(200).json({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Database keep-alive failed:", error);

    return res.status(503).json({
      status: "degraded",
      database: "unavailable",
    });
  }
}
