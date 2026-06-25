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

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

type AuthedRequest = Request & { user?: JwtPayload };

/**
 * Verifies the gateway-issued access token. Defence-in-depth: even though the
 * gateway authenticates, downstream services re-verify rather than trust blindly.
 */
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
      const secret = this.config.getOrThrow<string>("jwtAccessSecret");
      req.user = await this.jwt.verifyAsync<JwtPayload>(header.slice("Bearer ".length), { secret });
    } catch {
      throw new UnauthorizedException("Invalid or expired token");
    }
    return true;
  }
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): JwtPayload => {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    if (!req.user) {
      throw new UnauthorizedException();
    }
    return req.user;
  },
);
