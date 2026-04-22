import express from "express";
import helmet from "helmet";
import { router } from "./api/routes.js";
import { logger } from "./utils/logger.js";
import { sessionMiddleware } from "./auth/session.js";
import { webRouter } from "./web/routes.js";
import { loginRateLimiter, writeActionRateLimiter } from "./auth/rateLimit.js";

export function createApp(requestMiddleware?: express.RequestHandler): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("etag", false);
  app.set("trust proxy", 1);

  app.use(
    helmet({
      contentSecurityPolicy: false
    })
  );

  if (requestMiddleware) {
    app.use(requestMiddleware);
  }

  app.use("/login", loginRateLimiter);
  app.use(["/crawl", "/workers/run-once", "/processor/run-once", "/pipeline/run-all"], writeActionRateLimiter);

  app.use(sessionMiddleware());
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json({ limit: "1mb" }));
  app.use(webRouter);
  app.use(router);

  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    logger.error({ err: error }, "Unhandled API error");
    res.status(400).json({
      message: error instanceof Error ? error.message : "Unexpected error"
    });
  });

  return app;
}
