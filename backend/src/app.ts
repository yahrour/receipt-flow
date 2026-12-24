import express from "express";
import cors from "cors";
import logger from "morgan";
import createError from "http-errors";
import { toNodeHandler } from "better-auth/node";
import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import helmet from "helmet";
import { env } from "./config/env.js";
import { auth } from "./lib/index.js";
import { healthRouter } from "./routes/health.route.js";
import { receiptsRouter } from "./routes/receipts.route.js";
import { analyticsRouter } from "./routes/analytics.route.js";
import { userRouter } from "./routes/user.route.js";
import { preferencesRouter } from "./routes/preferences.route.js";
import { fail } from "./utils/index.js";

export const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  }),
);

const logFormat = env.NODE_ENV === "production" ? "combined" : "dev";
app.use(logger(logFormat));

app.use("/api", healthRouter);
app.all("/api/auth/*", toNodeHandler(auth));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use("/api/users", userRouter);
app.use("/api/receipts", receiptsRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/preferences", preferencesRouter);

// catch 404 and forward to the error handler
app.use((_req: Request, _res: Response, next: NextFunction) => {
  next(createError.NotFound());
});

// global error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof z.ZodError) {
    return fail(res, "Invalid request", 400);
  }

  const status = createError.isHttpError(err) ? err.status : 500;
  const message =
    status >= 500 && env.NODE_ENV === "production"
      ? "Internal Server Error"
      : err instanceof Error
        ? err.message
        : "Something went wrong";

  return fail(res, message, status);
});
