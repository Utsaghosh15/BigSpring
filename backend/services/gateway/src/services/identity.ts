import axios from "axios";
import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const IDENTITY_URL =
  process.env.IDENTITY_SERVICE_URL || "http://localhost:3005";

export async function resolvePermissions(user_id: string) {
  const response = await axios.post(
    `${IDENTITY_URL}/resolve-permissions`,
    { user_id },
    { timeout: 30_000 }
  );
  return response.data as {
    allowed_play_ids: string[];
    company_id: string;
  };
}

export async function clearPermissions(user_id: string) {
  await axios.delete(`${IDENTITY_URL}/permissions/${user_id}`, {
    timeout: 30_000,
  });
}
