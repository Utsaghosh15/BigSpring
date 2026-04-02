import axios from "axios";
import path from "path";
import dotenv from "dotenv";

// Must reach backend/.env (same as gateway/src/index.ts). From src/services or dist/services: four levels up.
dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });

function agentBaseUrl(): string {
  const explicit = process.env.AGENT_SERVICE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const port = process.env.AGENT_PORT?.trim() || "8001";
  return `http://localhost:${port}`;
}

const AGENT_URL = agentBaseUrl();

export interface StreamChunk {
  type: string;
  data: string;
}

export async function* streamAgentSearch(payload: object): AsyncGenerator<StreamChunk> {
  const response = await axios.post(
    `${AGENT_URL}/agent/search`,
    payload,
    {
      responseType: "stream",
      timeout: 0,
    }
  );

  let buffer = "";
  for await (const chunk of response.data as AsyncIterable<Buffer>) {
    buffer += chunk.toString();
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const parsed = JSON.parse(trimmed) as { type?: string; data?: unknown };
        const t = parsed.type ?? "TRACE";
        const d =
          typeof parsed.data === "string"
            ? parsed.data
            : JSON.stringify(parsed.data ?? "");
        yield { type: t, data: d };
      } catch {
        /* skip */
      }
    }
  }
  if (buffer.trim()) {
    try {
      const parsed = JSON.parse(buffer.trim()) as { type?: string; data?: unknown };
      const t = parsed.type ?? "TRACE";
      const d =
        typeof parsed.data === "string"
          ? parsed.data
          : JSON.stringify(parsed.data ?? "");
      yield { type: t, data: d };
    } catch {
      /* ignore */
    }
  }
}
