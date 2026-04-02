import { pool } from "../db";

export interface EvaluationRow {
  id: string;
  user_id: string;
  company_id: string;
  play_id: string | null;
  query: string | null;
  intent: string | null;
  generated_answer: string | null;
  overall_pass: boolean | null;
  eval_model: string | null;
  created_at: string;
  metrics: Array<{
    metric_name: string;
    score: number | null;
    threshold: number | null;
    passed: boolean | null;
    reason: string | null;
  }>;
}

export async function listEvaluationsForCompany(
  company_id: string,
  limit = 50
): Promise<EvaluationRow[]> {
  const ev = await pool.query(
    `
    SELECT
      id::text,
      user_id,
      company_id,
      play_id,
      query,
      intent,
      generated_answer,
      overall_pass,
      eval_model,
      created_at::text
    FROM evaluations
    WHERE company_id = $1
    ORDER BY created_at DESC
    LIMIT $2
    `,
    [company_id, limit]
  );
  if (ev.rows.length === 0) {
    return [];
  }
  const ids = ev.rows.map((r) => r.id);
  const m = await pool.query(
    `
    SELECT
      evaluation_id::text,
      metric_name,
      score::float8,
      threshold::float8,
      passed,
      reason
    FROM evaluation_metrics
    WHERE evaluation_id = ANY($1::uuid[])
    ORDER BY metric_name
    `,
    [ids]
  );
  const byEval = new Map<string, EvaluationRow["metrics"]>();
  for (const row of m.rows) {
    const eid = row.evaluation_id as string;
    const list = byEval.get(eid) ?? [];
    list.push({
      metric_name: row.metric_name,
      score: row.score,
      threshold: row.threshold,
      passed: row.passed,
      reason: row.reason,
    });
    byEval.set(eid, list);
  }
  return ev.rows.map((r) => ({
    id: r.id,
    user_id: r.user_id,
    company_id: r.company_id,
    play_id: r.play_id,
    query: r.query,
    intent: r.intent,
    generated_answer: r.generated_answer,
    overall_pass: r.overall_pass,
    eval_model: r.eval_model,
    created_at: r.created_at,
    metrics: byEval.get(r.id) ?? [],
  }));
}
