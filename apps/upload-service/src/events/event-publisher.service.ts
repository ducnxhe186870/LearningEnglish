import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { EventName, EventPayloadMap } from "@duancanhan/contracts";
import { Redis } from "ioredis";

/** Publishes domain events to Redis Pub/Sub channels (typed by the contracts package). */
@Injectable()
export class EventPublisher implements OnModuleDestroy {
  private readonly redis: Redis;

  constructor(config: ConfigService) {
    this.redis = new Redis(config.getOrThrow<string>("redisUrl"));
  }

  async publish<E extends EventName>(channel: E, payload: EventPayloadMap[E]): Promise<void> {
    await this.redis.publish(channel, JSON.stringify(payload));
  }

  onModuleDestroy(): void {
    this.redis.disconnect();
  }
}
