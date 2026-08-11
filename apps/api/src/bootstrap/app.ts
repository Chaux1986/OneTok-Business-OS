import Fastify from "fastify";

import helmet from "@fastify/helmet";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import multipart from "@fastify/multipart";

import {
  registerRoutes,
} from "./routes.js";

import authPlugin from "../modules/auth/plugins/auth.plugin.js";

import {
  errorHandlerPlugin,
} from "../plugins/error-handler.plugin.js";

import { env } from "../config/env.js";


const DEFAULT_CORS_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:3000",
];


function corsOrigins() {
  if (!env.CORS_ORIGIN) {
    return DEFAULT_CORS_ORIGINS;
  }
  return env.CORS_ORIGIN
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}


export async function createApp() {

  const app =
    Fastify({
      logger: true,
    });


  await app.register(
    errorHandlerPlugin,
  );


  await app.register(
    helmet,
  );


  await app.register(cors, {
    origin: corsOrigins(),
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


  const uuidParamPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  app.addHook("preValidation", async (request, reply) => {
    const params = request.params as Record<string, unknown>;
    for (const name of ["id", "customerId"] as const) {
      const value = params[name];
      if (typeof value === "string" && !uuidParamPattern.test(value)) {
        return reply.code(400).send({
          success: false,
          error: `Invalid ${name} parameter: expected a UUID`,
        });
      }
    }
  });


  await registerRoutes(
    app,
  );


  return app;

}
