import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser, type JwtPayload, JwtAccessGuard } from "../auth/jwt-access.guard";
import {
  CreateTopicDto,
  QuizResultDto,
  ReviewDto,
  UpdateVocabularyDto,
} from "./dto";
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

  @Get("stats")
  getStats(@CurrentUser() user: JwtPayload) {
    return this.learning.getStats(user.sub);
  }

  @Get("topics/:id/vocabularies")
  listVocabularies(@CurrentUser() user: JwtPayload, @Param("id") topicId: string) {
    return this.learning.listVocabularies(user.sub, topicId);
  }

  @Get("vocabularies/:id/flashcard")
  getFlashcard(@CurrentUser() user: JwtPayload, @Param("id") vocabularyId: string) {
    return this.learning.getFlashcard(user.sub, vocabularyId);
  }

  @Patch("vocabularies/:id")
  updateVocabulary(
    @CurrentUser() user: JwtPayload,
    @Param("id") id: string,
    @Body() dto: UpdateVocabularyDto,
  ) {
    return this.learning.updateVocabulary(user.sub, id, dto);
  }

  @Delete("vocabularies/:id")
  deleteVocabulary(@CurrentUser() user: JwtPayload, @Param("id") id: string) {
    return this.learning.deleteVocabulary(user.sub, id);
  }

  @Post("reviews")
  recordReview(@CurrentUser() user: JwtPayload, @Body() dto: ReviewDto) {
    return this.learning.recordReview(user.sub, dto.vocabularyId, dto.rating);
  }

  @Post("quizzes")
  recordQuiz(@CurrentUser() user: JwtPayload, @Body() dto: QuizResultDto) {
    return this.learning.recordQuiz(user.sub, dto);
  }
}
