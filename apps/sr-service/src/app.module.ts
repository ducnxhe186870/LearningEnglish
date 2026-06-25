import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";

// Placeholder module — reserves the SM-2 spaced-repetition service (Phase 8).
@Module({
  controllers: [HealthController],
})
export class AppModule {}
