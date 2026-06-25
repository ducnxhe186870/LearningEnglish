import { Injectable, Logger } from "@nestjs/common";
import type { Request, Response } from "express";
import { type ClientRequest, type IncomingMessage, request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { REQUEST_ID_HEADER } from "../common/request-id.middleware";

/** Global prefix configured in main.ts (`app.setGlobalPrefix("api")`). */
const GATEWAY_PREFIX = "/api";

/** Per-hop headers that must not be copied verbatim across the proxy boundary. */
const REQUEST_STRIP = new Set(["host", "connection"]);
const RESPONSE_STRIP = new Set(["connection", "keep-alive", "transfer-encoding"]);

const UPSTREAM_TIMEOUT_MS = 15_000;

/**
 * Streaming reverse proxy. Pipes the raw request body straight to the target
 * service and the upstream response straight back to the client — no buffering,
 * so large file uploads flow Client -> Gateway -> Upload Service without ever
 * being held in the Gateway's memory.
 */
@Injectable()
export class ProxyService {
  private readonly logger = new Logger(ProxyService.name);

  forward(req: Request, res: Response, targetBase: string): Promise<void> {
    return new Promise<void>((resolve) => {
      // Strip the gateway prefix; keep the remaining path + query verbatim.
      const downstreamPath = req.originalUrl.slice(GATEWAY_PREFIX.length) || "/";
      const target = new URL(downstreamPath, targetBase);
      const client = target.protocol === "https:" ? httpsRequest : httpRequest;

      const headers: Record<string, string | string[]> = {};
      for (const [key, value] of Object.entries(req.headers)) {
        if (value === undefined || REQUEST_STRIP.has(key.toLowerCase())) {
          continue;
        }
        headers[key] = value;
      }

      const proxyReq: ClientRequest = client(
        target,
        { method: req.method, headers },
        (proxyRes: IncomingMessage) => {
          res.status(proxyRes.statusCode ?? 502);
          for (const [key, value] of Object.entries(proxyRes.headers)) {
            if (value !== undefined && !RESPONSE_STRIP.has(key.toLowerCase())) {
              res.setHeader(key, value);
            }
          }
          proxyRes.pipe(res);
          proxyRes.on("end", resolve);
          res.on("close", resolve);
        },
      );

      proxyReq.setTimeout(UPSTREAM_TIMEOUT_MS, () => {
        proxyReq.destroy(new Error("upstream timeout"));
      });

      proxyReq.on("error", (err: Error) => {
        const requestId = String(req.headers[REQUEST_ID_HEADER] ?? "");
        this.logger.error(`[${requestId}] proxy ${req.method} ${target.href} -> ${err.message}`);
        if (!res.headersSent) {
          res.status(502).json({
            statusCode: 502,
            message: "Upstream service unavailable",
            error: "Bad Gateway",
            requestId,
            path: req.originalUrl,
            timestamp: new Date().toISOString(),
          });
        } else {
          res.end();
        }
        resolve();
      });

      req.pipe(proxyReq);
    });
  }
}
