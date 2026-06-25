import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EVENTS, type VocabExtractedPayload } from "@duancanhan/contracts";
import { Redis } from "ioredis";
import { LearningService } from "../learning/learning.service";

@Injectable()
export class EventSubscriber implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventSubscriber.name);
  private readonly sub: Redis;

  constructor(
    config: ConfigService,
    private readonly learning: LearningService,
  ) {
    this.sub = new Redis(config.getOrThrow<string>("redisUrl"));
  }

  async onModuleInit(): Promise<void> {
    await this.sub.subscribe(EVENTS.VocabExtracted);
    this.sub.on("message", (_channel: string, message: string) => {
      void this.dispatch(message);
    });
    this.logger.log(`Subscribed to ${EVENTS.VocabExtracted}`);
  }

  private async dispatch(message: string): Promise<void> {
    try {
      const payload = JSON.parse(message) as VocabExtractedPayload;
      await this.learning.handleVocabExtracted(payload);
    } catch (err) {
      this.logger.error(`Failed to handle VocabExtracted: ${String(err)}`);
    }
  }

  onModuleDestroy(): void {
    this.sub.disconnect();
  }
}
