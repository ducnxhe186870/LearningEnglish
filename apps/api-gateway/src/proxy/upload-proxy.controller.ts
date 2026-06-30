import { Controller, Get, Post, Req, Res } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Request, Response } from "express";
import type { AppConfig } from "../config/configuration";
import { ProxyService } from "./proxy.service";

/**
 * Routes `POST /api/uploads` to the Upload service. The global body parser is
 * disabled (see main.ts), so the multipart stream is piped straight through —
 * the file is never buffered in the Gateway. Protected by the global JwtAuthGuard.
 */
@Controller("uploads")
export class UploadProxyController {
  constructor(
    private readonly proxy: ProxyService,
    private readonly config: ConfigService,
  ) {}

  @Post()
  upload(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(
      req,
      res,
      this.config.getOrThrow<AppConfig["services"]>("services").upload,
    );
  }

  @Get()
  list(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(
      req,
      res,
      this.config.getOrThrow<AppConfig["services"]>("services").upload,
    );
  }

  // Streams the raw uploaded file (e.g. an image) back to the owner.
  @Get(":id/file")
  file(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(
      req,
      res,
      this.config.getOrThrow<AppConfig["services"]>("services").upload,
    );
  }
}
