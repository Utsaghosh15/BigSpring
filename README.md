# BigSpring

Knowledge-to-action search for sales and training teams: a **GraphQL gateway**, **microfrontend (MFE) shell**, and **RAG-style agent** backed by **Postgres**, **Qdrant**, and **Redis**.

## Repository layout

| Path | Role |
|------|------|
| `frontend/shell` | Host app (module federation); loads auth, chat, results, history remotes |
| `frontend/auth`, `chat`, `results`, `history` | Remote MFEs (Vite + React) |
| `frontend/shared` | Shared package consumed by MFEs |
| `backend/services/gateway` | Apollo GraphQL server (HTTP + WebSocket) |
| `backend/services/identity` | Sessions / identity HTTP API |
| `backend/services/agent` | LangGraph-style agent (FastAPI, streaming search) |
| `backend/services/retrieval` | Hybrid retrieval over Qdrant (FastAPI) |
| `backend/services/history` | Past submission search (FastAPI) |
| `backend/docker-compose.yml` | Postgres, Qdrant, Redis only (dev data stores) |
| `backend/ingestion` | Content ingestion utilities (see that folder for usage) |

Single frontend env file: copy `frontend/.env.example` → `frontend/.env` and set all `VITE_*` values. Backend services read `backend/.env` (create it locally; do not commit secrets).

## Prerequisites

- **Node.js** 20+ and **npm**
- **Python** 3.11+ (virtualenv per Python service)
- **Docker** (for `docker-compose` data stores)

## Data stores (development)

From `backend/`:

```bash
docker compose up -d
```

This starts:

- **Postgres** on host port **5433** → container `5432` (avoids clashing with a local Postgres on 5432)
- **Qdrant** on **6333**
- **Redis** on **6379**

Set `POSTGRES_PORT=5433` in `backend/.env` when using this stack.

## Default service ports

| Port | Service |
|------|---------|
| 3000 | Shell (Vite preview in `dev`) |
| 3001–3004 | Auth, chat, results, history MFEs |
| 3005 | Identity |
| 4000 | GraphQL gateway (`GATEWAY_PORT`) |
| 8001 | Agent (`AGENT_PORT`) |
| 8002 | Retrieval (`RETRIEVAL_PORT`) |
| 8003 | History (`HISTORY_PORT`) |

Python services are FastAPI apps; run them with **uvicorn** on the ports above (from each service directory after installing `requirements.txt` and activating a venv). Node services use `npm run dev` (see each package’s `package.json`).

## Environment variables (overview)

**`backend/.env`** (examples; adjust for your machine):

- **Postgres**: `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`
- **Qdrant**: `QDRANT_HOST`, `QDRANT_PORT`
- **Redis**: `REDIS_HOST`, `REDIS_PORT`
- **LLM / tools**: `OPENAI_API_KEY` (and optional keys for eval or tracing you configure)
- **Ports**: `GATEWAY_PORT`, `IDENTITY_PORT`, `AGENT_PORT`, `RETRIEVAL_PORT`, `HISTORY_PORT`
- **Debugging**: `RETRIEVAL_DEBUG=1` enables verbose retrieval scope logging on the retrieval service

**`frontend/.env`**: `VITE_GATEWAY_URL`, `VITE_GATEWAY_WS_URL`, and `VITE_*_MFE_ORIGIN` / `VITE_SHELL_ORIGIN` must point at the shell, MFEs, and **gateway** you actually run. For **Cloudflare quick tunnels**, use one tunnel per port; the **gateway tunnel must match** `VITE_GATEWAY_*` (not the shell URL alone). See comments in `frontend/.env.example`.

## Typical local development

1. Start **Docker** data stores (`docker compose` above).
2. Configure **`backend/.env`** and **`frontend/.env`**.
3. Install dependencies and run **gateway**, **identity**, **agent**, **retrieval**, and **history** (Node + Python as applicable).
4. In `frontend/`, install and run the **shell** and each **MFE** so federation remotes resolve (same ports as in `.env`).

Use each service’s `/health` or GraphQL endpoint to confirm things are up before loading the shell in the browser.

## License

Private / unlicensed unless you add a `LICENSE` file.
