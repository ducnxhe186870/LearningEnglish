import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { configuration, validateQuizEnv } from "./config/configuration";
import { HealthController } from "./health.controller";
import { GeminiQuizGenerator } from "./quiz/gemini-quiz.generator";
import { QuizController } from "./quiz/quiz.controller";
import { QuizService } from "./quiz/quiz.service";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateQuizEnv,
      envFilePath: ["../../.env", ".env"],
    }),
    JwtModule.register({}),
  ],
  controllers: [HealthController, QuizController],
  providers: [QuizService, GeminiQuizGenerator],
})
export class AppModule {}
