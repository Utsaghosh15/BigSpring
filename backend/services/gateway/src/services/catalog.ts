import { pool } from "../db";

export async function listCompanies() {
  const r = await pool.query(
    `SELECT id, name, description FROM companies ORDER BY name ASC`
  );
  return r.rows as {
    id: string;
    name: string;
    description: string | null;
  }[];
}

export async function listUsersByCompany(company_id: string) {
  const r = await pool.query(
    `SELECT id, username, display_name, role, company_id
     FROM users
     WHERE company_id = $1
     ORDER BY username ASC`,
    [company_id]
  );
  return r.rows as {
    id: string;
    username: string;
    display_name: string | null;
    role: string | null;
    company_id: string;
  }[];
}

export async function listPlaysForUser(user_id: string) {
  const r = await pool.query(
    `SELECT DISTINCT p.id, p.title
     FROM plays p
     INNER JOIN play_assignments pa ON pa.play_id = p.id
     WHERE pa.user_id = $1 AND (p.is_active IS DISTINCT FROM FALSE)
     ORDER BY p.title ASC`,
    [user_id]
  );
  return r.rows as { id: string; title: string }[];
}
