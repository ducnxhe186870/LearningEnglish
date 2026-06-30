import { Controller, Get, Patch, Post, Req, Res } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Request, Response } from "express";
import { Public } from "../auth/public.decorator";
import type { AppConfig } from "../config/configuration";
import { ProxyService } from "./proxy.service";

/** Routes `/api/auth/*` to the Auth service. */
@Controller("auth")
export class AuthProxyController {
  constructor(
    private readonly proxy: ProxyService,
    private readonly config: ConfigService,
  ) {}

  private base(): string {
    return this.config.getOrThrow<AppConfig["services"]>("services").auth;
  }

  // Token-issuing routes are public — no Bearer token exists yet.
  @Public()
  @Post("register")
  register(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Public()
  @Post("login")
  login(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Public()
  @Post("refresh")
  refresh(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Public()
  @Post("forgot-password")
  forgotPassword(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Public()
  @Post("reset-password")
  resetPassword(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Public()
  @Post("verify-email")
  verifyEmail(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  // Google OAuth entry point — redirects to Google's consent screen.
  @Public()
  @Get("google")
  google(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  // Google OAuth callback — Google redirects here; we hand off to the Auth service.
  @Public()
  @Get("google/callback")
  googleCallback(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  // Protected: resends for the signed-in user (guarded before forwarding).
  @Post("resend-verification")
  resendVerification(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  // Protected by the global JwtAuthGuard before forwarding.
  @Get("me")
  me(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Patch("me")
  updateMe(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }
}
