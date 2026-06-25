import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export const REQUEST_ID_HEADER = "x-request-id";

/**
 * Ensures every request carries a correlation id. Reuses an incoming
 * `x-request-id` (e.g. from Cloudflare) or generates one, and echoes it back
 * on the response so it can be propagated to downstream services and logs.
 *
 * Registered globally via `app.use()` in main.ts (functional form avoids
 * Express 5 wildcard route-matching quirks with MiddlewareConsumer).
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.headers[REQUEST_ID_HEADER];
  const requestId = (Array.isArray(incoming) ? incoming[0] : incoming) ?? randomUUID();
  req.headers[REQUEST_ID_HEADER] = requestId;
  res.setHeader(REQUEST_ID_HEADER, requestId);
  next();
}
