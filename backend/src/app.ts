import express from "express";
import cors from "cors";
import api from "./routes";
import { notFound, errorHandler } from "./middleware/errorHandler";

// Builds the Express app. Kept separate from server.ts so it can be imported in tests.
export function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173" }));
  app.use(express.json());

  app.use("/api", api);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
