import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { REQUEST_ID_HEADER } from "./request-id.middleware";

/** Uniform error envelope returned by the gateway for every failure. */
interface ErrorEnvelope {
  statusCode: number;
  message: string | string[];
  error: string;
  requestId: string;
  path: string;
  timestamp: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let message: string | string[] = "Internal server error";
    let error = "InternalServerError";

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      if (typeof body === "string") {
        message = body;
      } else if (typeof body === "object" && body !== null) {
        const record = body as Record<string, unknown>;
        message = (record.message as string | string[] | undefined) ?? exception.message;
        error = (record.error as string | undefined) ?? exception.name;
      }
    }

    const requestId = String(req.headers[REQUEST_ID_HEADER] ?? "");
    const envelope: ErrorEnvelope = {
      statusCode: status,
      message,
      error,
      requestId,
      path: req.url,
      timestamp: new Date().toISOString(),
    };

    if (status >= 500) {
      this.logger.error(`[${requestId}] ${req.method} ${req.url} -> ${status}`, exception);
    }

    res.status(status).json(envelope);
  }
}
