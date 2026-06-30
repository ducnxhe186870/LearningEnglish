import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EVENTS, type VocabReadyPayload } from "@duancanhan/contracts";
import { Redis } from "ioredis";
import { NotificationService } from "../notification/notification.service";

@Injectable()
export class EventSubscriber implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventSubscriber.name);
  private readonly sub: Redis;

  constructor(
    config: ConfigService,
    private readonly notifications: NotificationService,
  ) {
    this.sub = new Redis(config.getOrThrow<string>("redisUrl"));
  }

  async onModuleInit(): Promise<void> {
    await this.sub.subscribe(EVENTS.VocabReady);
    this.sub.on("message", (_channel: string, message: string) => {
      void this.dispatch(message);
    });
    this.logger.log(`Subscribed to ${EVENTS.VocabReady}`);
  }

  private async dispatch(message: string): Promise<void> {
    try {
      const payload = JSON.parse(message) as VocabReadyPayload;
      await this.notifications.handleVocabReady(payload);
    } catch (err) {
      this.logger.error(`Failed to handle VocabReady: ${String(err)}`);
    }
  }

  onModuleDestroy(): void {
    this.sub.disconnect();
  }
}
