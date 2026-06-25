import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  Logger,
  type NestInterceptor,
} from "@nestjs/common";
import type { Request } from "express";
import { type Observable } from "rxjs";
import { tap } from "rxjs/operators";
import { REQUEST_ID_HEADER } from "./request-id.middleware";

/** Logs each request with its correlation id and latency. */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger("HTTP");

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const requestId = String(req.headers[REQUEST_ID_HEADER] ?? "");
    const startedAt = Date.now();

    return next.handle().pipe(
      tap(() => {
        this.logger.log(`[${requestId}] ${req.method} ${req.url} ${Date.now() - startedAt}ms`);
      }),
    );
  }
}
