import { Controller, Get, Patch, Post, Req, Res } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Request, Response } from "express";
import type { AppConfig } from "../config/configuration";
import { ProxyService } from "./proxy.service";

/**
 * Routes the Notification service's APIs. All routes are protected by the
 * global JwtAuthGuard, which validates the token before forwarding.
 */
@Controller("notifications")
export class NotificationProxyController {
  constructor(
    private readonly proxy: ProxyService,
    private readonly config: ConfigService,
  ) {}

  private base(): string {
    return this.config.getOrThrow<AppConfig["services"]>("services").notification;
  }

  @Get()
  list(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Get("unread-count")
  unreadCount(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Post("read-all")
  markAllRead(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Patch(":id/read")
  markRead(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }
}
