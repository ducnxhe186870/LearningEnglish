import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";

// Placeholder module — reserves the service in the architecture (Phase 8).
@Module({
  controllers: [HealthController],
})
export class AppModule {}
