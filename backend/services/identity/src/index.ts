import express from "express";
import cors from "cors";
import path from "path";
import dotenv from "dotenv";
import { router } from "./routes";

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const app = express();
app.use(cors());
app.use(express.json());
app.use("/", router);

const PORT = Number(process.env.IDENTITY_PORT) || 3005;
app.listen(PORT, () => {
  console.log(`Identity Service running on port ${PORT}`);
});
