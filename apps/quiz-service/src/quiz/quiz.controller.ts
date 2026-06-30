import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { CurrentUser, type JwtPayload, JwtAccessGuard } from "../auth/jwt-access.guard";
import { QuizService } from "./quiz.service";

@Controller("quizzes")
@UseGuards(JwtAccessGuard)
export class QuizController {
  constructor(private readonly quiz: QuizService) {}

  /** GET /quizzes/generate?topicId=&count= — an AI-generated quiz from the user's vocab. */
  @Get("generate")
  generate(
    @CurrentUser() user: JwtPayload,
    @Query("topicId") topicId?: string,
    @Query("count") count?: string,
  ) {
    const parsed = Number(count);
    return this.quiz.generate(user.sub, {
      topicId: topicId || undefined,
      count: Number.isFinite(parsed) ? parsed : undefined,
    });
  }
}
