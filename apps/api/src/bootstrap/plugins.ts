import type { FastifyInstance } from "fastify";

import helmet from "@fastify/helmet";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import multipart from "@fastify/multipart";

import authPlugin from "../modules/auth/plugins/auth.plugin.js";

import {
  errorHandlerPlugin,
} from "../plugins/error-handler.plugin.js";

export async function registerPlugins(
  app: FastifyInstance,
) {
  await app.register(
    errorHandlerPlugin,
  );

  await app.register(
    helmet,
  );

  await app.register(cors, {
    origin: [
      "http://localhost:5173",
      "http://localhost:3000",
    ],
    credentials: true,
  });

  await app.register(cookie);

  await app.register(rateLimit, {
    max: 100,
    timeWindow: "1 minute",
  });

  await app.register(
    authPlugin,
  );

  await app.register(multipart, {
    limits: { fileSize: 10 * 1024 * 1024 },
  });
}
