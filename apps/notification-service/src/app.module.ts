import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";

// Placeholder module — reserves the notification service (Phase 9).
@Module({
  controllers: [HealthController],
})
export class AppModule {}
