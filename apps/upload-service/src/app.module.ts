import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { JwtAccessGuard } from "./auth/jwt-access.guard";
import { configuration, validateUploadEnv } from "./config/configuration";
import { EventPublisher } from "./events/event-publisher.service";
import { ExtractionService } from "./extraction/extraction.service";
import { StorageService } from "./storage/storage.service";
import { UploadController } from "./upload/upload.controller";
import { UploadService } from "./upload/upload.service";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateUploadEnv,
      envFilePath: ["../../.env", ".env"],
    }),
    JwtModule.register({}),
  ],
  controllers: [UploadController],
  providers: [UploadService, StorageService, ExtractionService, EventPublisher, JwtAccessGuard],
})
export class AppModule {}
