import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { JwtAccessGuard } from "./auth/jwt-access.guard";
import { configuration, validateLearningEnv } from "./config/configuration";
import { EventPublisher } from "./events/event-publisher.service";
import { EventSubscriber } from "./events/event-subscriber.service";
import { LearningController } from "./learning/learning.controller";
import { LearningService } from "./learning/learning.service";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateLearningEnv,
      envFilePath: ["../../.env", ".env"],
    }),
    JwtModule.register({}),
  ],
  controllers: [LearningController],
  providers: [LearningService, EventPublisher, EventSubscriber, JwtAccessGuard],
})
export class AppModule {}
