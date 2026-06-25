import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  EVENTS,
  type FileUploadedPayload,
  type TextExtractedPayload,
} from "@duancanhan/contracts";
import { Redis } from "ioredis";
import { AiService } from "../ai/ai.service";

/** Subscribes to upload pipeline events and routes them to the AI service. */
@Injectable()
export class EventSubscriber implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventSubscriber.name);
  private readonly sub: Redis;

  constructor(
    config: ConfigService,
    private readonly ai: AiService,
  ) {
    this.sub = new Redis(config.getOrThrow<string>("redisUrl"));
  }

  async onModuleInit(): Promise<void> {
    await this.sub.subscribe(EVENTS.FileUploaded, EVENTS.TextExtracted);
    this.sub.on("message", (channel: string, message: string) => {
      void this.dispatch(channel, message);
    });
    this.logger.log(`Subscribed to ${EVENTS.FileUploaded}, ${EVENTS.TextExtracted}`);
  }

  private async dispatch(channel: string, message: string): Promise<void> {
    try {
      const payload: unknown = JSON.parse(message);
      if (channel === EVENTS.FileUploaded) {
        await this.ai.handleFileUploaded(payload as FileUploadedPayload);
      } else if (channel === EVENTS.TextExtracted) {
        await this.ai.handleTextExtracted(payload as TextExtractedPayload);
      }
    } catch (err) {
      this.logger.error(`Failed to handle ${channel} event: ${String(err)}`);
    }
  }

  onModuleDestroy(): void {
    this.sub.disconnect();
  }
}
