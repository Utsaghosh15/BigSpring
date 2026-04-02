import { Router } from "express";
import { pool } from "./db";
import { redis } from "./redis";

export const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "identity" });
});

router.post("/resolve-permissions", async (req, res) => {
  const { user_id } = req.body as { user_id?: string };
  if (!user_id) {
    return res.status(400).json({ error: "user_id required" });
  }
  try {
    const cacheKey = `permission:${user_id}`;
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json(JSON.parse(cached));
    }

    const userResult = await pool.query(
      `SELECT company_id FROM users WHERE id = $1`,
      [user_id]
    );
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }
    const company_id = userResult.rows[0].company_id as string;

    const paResult = await pool.query(
      `SELECT DISTINCT pa.play_id
       FROM play_assignments pa
       INNER JOIN plays p ON p.id = pa.play_id AND (p.is_active IS DISTINCT FROM FALSE)
       WHERE pa.user_id = $1
       ORDER BY pa.play_id`,
      [user_id]
    );
    const allowed_play_ids = paResult.rows.map((r) => r.play_id as string);

    const permission = { allowed_play_ids, company_id };
    await redis.set(cacheKey, JSON.stringify(permission));
    return res.json(permission);
  } catch (err) {
    console.error("Identity error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/permissions/:user_id", async (req, res) => {
  const { user_id } = req.params;
  await redis.del(`permission:${user_id}`);
  return res.json({ message: "Permission cache cleared" });
});
