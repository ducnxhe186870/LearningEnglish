import { Controller, Delete, Get, Patch, Post, Req, Res } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Request, Response } from "express";
import type { AppConfig } from "../config/configuration";
import { ProxyService } from "./proxy.service";

/**
 * Routes the Learning service's read/write APIs. All routes are protected by
 * the global JwtAuthGuard, which validates the token before forwarding.
 */
@Controller()
export class LearningProxyController {
  constructor(
    private readonly proxy: ProxyService,
    private readonly config: ConfigService,
  ) {}

  private base(): string {
    return this.config.getOrThrow<AppConfig["services"]>("services").learning;
  }

  @Get("topics")
  listTopics(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Post("topics")
  createTopic(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Get("stats")
  getStats(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Get("leaderboard")
  getLeaderboard(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Patch("preferences")
  updatePreferences(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Get("topics/:id/vocabularies")
  listVocabularies(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Get("vocabularies/favorites")
  listFavorites(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Get("vocabularies/search")
  searchVocabularies(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Get("vocabularies/by-file/:fileId")
  listVocabulariesByFile(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Get("vocabularies/:id/flashcard")
  getFlashcard(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Patch("vocabularies/:id")
  updateVocabulary(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Delete("vocabularies/:id")
  deleteVocabulary(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Post("reviews")
  recordReview(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }

  @Post("quizzes")
  recordQuiz(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.proxy.forward(req, res, this.base());
  }
}
