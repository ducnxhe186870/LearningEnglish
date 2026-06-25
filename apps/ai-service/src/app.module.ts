import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AiService } from "./ai/ai.service";
import { configuration, validateAiEnv } from "./config/configuration";
import { EventPublisher } from "./events/event-publisher.service";
import { EventSubscriber } from "./events/event-subscriber.service";
import { extractorProvider } from "./extractor/extractor.provider";
import { HealthController } from "./health/health.controller";
import { ObjectReader } from "./storage/object-reader.service";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateAiEnv,
      envFilePath: ["../../.env", ".env"],
    }),
  ],
  controllers: [HealthController],
  providers: [AiService, EventPublisher, EventSubscriber, ObjectReader, extractorProvider],
})
export class AppModule {}
