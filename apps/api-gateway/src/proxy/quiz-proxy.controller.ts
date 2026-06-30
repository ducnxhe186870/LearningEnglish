import { Controller, Get, Req, Res } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Request, Response } from "express";
import type { AppConfig } from "../config/configuration";
import { ProxyService } from "./proxy.service";

/**
 * Routes AI quiz generation to the Quiz service. Recording quiz *results*
 * (`POST /quizzes`) still lives in the Learning service — only the read-only
 * `GET /quizzes/generate` is served here. Protected by the global JwtAuthGuard.
 */
@Controller("quizzes")
export class QuizProxyController {
  constructor(
    private readonly proxy: ProxyService,
    private readonly config: ConfigService,
  ) {}

  private base(): string {
    return this.config.getOrThrow<AppConfig["services"]>("services").quiz;
  }

  @Get("generate")
  generate(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }
}
