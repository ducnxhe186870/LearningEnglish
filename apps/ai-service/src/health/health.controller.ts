import { Controller, Get } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { AiConfig } from "../config/configuration";

@Controller("health")
export class HealthController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  check(): { status: string; provider: string; uptime: number } {
    return {
      status: "ok",
      provider: this.config.getOrThrow<AiConfig["provider"]>("provider"),
      uptime: process.uptime(),
    };
  }
}
