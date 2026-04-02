import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@apollo/server/express4";
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";
import { makeExecutableSchema } from "@graphql-tools/schema";
import axios from "axios";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { useServer } from "graphql-ws/lib/use/ws";
import http from "http";
import path from "path";
import { WebSocketServer } from "ws";
import { resolvers } from "./resolvers";
import { typeDefs } from "./schema";
import { listEvaluationsForCompany } from "./services/evaluations";

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const IDENTITY_URL =
  process.env.IDENTITY_SERVICE_URL || "http://localhost:3005";

async function main() {
  const app = express();
  const httpServer = http.createServer(app);

  app.use(
    cors<cors.CorsRequest>({
      origin: true,
      credentials: true,
    })
  );
  app.use(express.json());

  app.post("/resolve-permissions", async (req, res) => {
    try {
      const r = await axios.post(
        `${IDENTITY_URL}/resolve-permissions`,
        req.body,
        { timeout: 30_000, validateStatus: () => true }
      );
      res.status(r.status).json(r.data);
    } catch (err) {
      console.error("Gateway proxy resolve-permissions:", err);
      res.status(502).json({ error: "identity_unreachable" });
    }
  });

  app.delete("/permissions/:user_id", async (req, res) => {
    try {
      const r = await axios.delete(
        `${IDENTITY_URL}/permissions/${req.params.user_id}`,
        { timeout: 30_000, validateStatus: () => true }
      );
      res.status(r.status).json(r.data);
    } catch (err) {
      console.error("Gateway proxy delete permissions:", err);
      res.status(502).json({ error: "identity_unreachable" });
    }
  });
  const schema = makeExecutableSchema({ typeDefs, resolvers });

  const wsServer = new WebSocketServer({
    server: httpServer,
    path: "/graphql",
  });
  const serverCleanup = useServer({ schema }, wsServer);

  const server = new ApolloServer({
    schema,
    plugins: [
      ApolloServerPluginDrainHttpServer({ httpServer }),
      {
        async serverWillStart() {
          return {
            async drainServer() {
              await serverCleanup.dispose();
            },
          };
        },
      },
    ],
  });

  await server.start();

  app.use("/graphql", expressMiddleware(server));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "gateway" });
  });

  app.get("/evaluations", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const companyId = req.query.company_id;
    if (typeof companyId !== "string" || !companyId.trim()) {
      res.status(400).json({ error: "company_id query parameter is required" });
      return;
    }
    try {
      const evaluations = await listEvaluationsForCompany(companyId.trim(), 50);
      res.json({ evaluations });
    } catch (err) {
      console.error("GET /evaluations:", err);
      res.status(500).json({ error: "failed_to_list_evaluations" });
    }
  });

  const PORT = Number(process.env.GATEWAY_PORT) || 4000;
  httpServer.listen(PORT, () => {
    console.log(`Gateway HTTP POST http://localhost:${PORT}/graphql`);
    console.log(`Gateway WebSocket ws://localhost:${PORT}/graphql`);
  });
}

main().catch(console.error);
