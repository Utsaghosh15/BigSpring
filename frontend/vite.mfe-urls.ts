/**
 * Module-federation remote URLs for local dev vs public tunnel demos.
 * Set origins in `frontend/.env` (see `frontend/.env.example`).
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** Directory that holds `frontend/.env` (shared across shell + MFE packages). */
export const frontendEnvDir = __dirname

export function mfeRemote(
  env: Record<string, string>,
  key: string,
  localPort: number
): string {
  const raw = env[key]?.trim()
  const origin = raw ? raw.replace(/\/$/, '') : `http://localhost:${localPort}`
  return `${origin}/assets/remoteEntry.js`
}
