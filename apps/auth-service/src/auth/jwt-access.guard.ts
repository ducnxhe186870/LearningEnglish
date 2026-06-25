import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
  createParamDecorator,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import type { AuthConfig } from "../config/configuration";
import type { JwtPayload } from "./auth.service";

type AuthedRequest = Request & { user?: JwtPayload };

/** Verifies the access token for first-party auth-service routes (e.g. /me). */
@Injectable()
export class JwtAccessGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new UnauthorizedException("Missing bearer token");
    }
    try {
      const secret = this.config.getOrThrow<AuthConfig["jwt"]>("jwt").accessSecret;
      req.user = await this.jwt.verifyAsync<JwtPayload>(header.slice("Bearer ".length), { secret });
    } catch {
      throw new UnauthorizedException("Invalid or expired token");
    }
    return true;
  }
}

/** Injects the verified JWT payload into a handler parameter. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): JwtPayload => {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    if (!req.user) {
      throw new UnauthorizedException();
    }
    return req.user;
  },
);
