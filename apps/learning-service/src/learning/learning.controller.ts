import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { CurrentUser, type JwtPayload, JwtAccessGuard } from "../auth/jwt-access.guard";
import { CreateTopicDto } from "./dto";
import { LearningService } from "./learning.service";

@Controller()
@UseGuards(JwtAccessGuard)
export class LearningController {
  constructor(private readonly learning: LearningService) {}

  @Get("topics")
  listTopics(@CurrentUser() user: JwtPayload) {
    return this.learning.listTopics(user.sub);
  }

  @Post("topics")
  createTopic(@CurrentUser() user: JwtPayload, @Body() dto: CreateTopicDto) {
    return this.learning.createTopic(user.sub, dto);
  }

  @Get("topics/:id/vocabularies")
  listVocabularies(@CurrentUser() user: JwtPayload, @Param("id") topicId: string) {
    return this.learning.listVocabularies(user.sub, topicId);
  }

  @Get("vocabularies/:id/flashcard")
  getFlashcard(@CurrentUser() user: JwtPayload, @Param("id") vocabularyId: string) {
    return this.learning.getFlashcard(user.sub, vocabularyId);
  }
}
