import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import {
  type OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import {
  EVENTS,
  type VocabReadyPayload,
  type EventEnvelope,
} from "@duancanhan/contracts";
import { Redis } from "ioredis";
import type { Server, Socket } from "socket.io";
import type { AppConfig } from "../config/configuration";

interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

/** Per-user room name so events fan out only to that user's sockets. */
const room = (userId: string): string => `user:${userId}`;

/**
 * Socket.IO gateway living on the API Gateway (the only externally-exposed
 * service). Authenticates each socket via the same JWT access token used for
 * REST, then relays Redis Pub/Sub domain events to the owning user in real time
 * — so the upload → AI → learning pipeline can notify the client the instant
 * vocabulary is ready, with no polling.
 */
@Injectable()
@WebSocketGateway({
  cors: { origin: true, credentials: true },
})
export class RealtimeGateway
  implements OnGatewayConnection, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(RealtimeGateway.name);
  private readonly sub: Redis;

  @WebSocketServer()
  private server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {
    this.sub = new Redis(this.config.getOrThrow<string>("redisUrl"));
  }

  async onModuleInit(): Promise<void> {
    await this.sub.subscribe(EVENTS.VocabReady, EVENTS.ReviewReminder);
    this.sub.on("message", (channel: string, message: string) => {
      this.relay(channel, message);
    });
    this.logger.log("Realtime gateway subscribed to vocab.ready / review.reminder");
  }

  /** Validate the JWT from the handshake and join the user's room (or disconnect). */
  async handleConnection(client: Socket): Promise<void> {
    const raw =
      (typeof client.handshake.auth?.token === "string"
        ? client.handshake.auth.token
        : undefined) ??
      (typeof client.handshake.query.token === "string"
        ? client.handshake.query.token
        : undefined);

    if (!raw) {
      client.disconnect(true);
      return;
    }
    try {
      const secret = this.config.getOrThrow<AppConfig["jwtAccessSecret"]>("jwtAccessSecret");
      const payload = await this.jwt.verifyAsync<JwtPayload>(raw, { secret });
      await client.join(room(payload.sub));
    } catch {
      client.disconnect(true);
    }
  }

  private relay(channel: string, message: string): void {
    let payload: EventEnvelope;
    try {
      payload = JSON.parse(message) as EventEnvelope;
    } catch {
      return;
    }
    if (!payload.userId) return;

    if (channel === EVENTS.VocabReady) {
      const p = payload as VocabReadyPayload;
      this.server.to(room(p.userId)).emit("vocab-ready", {
        fileId: p.fileId,
        vocabCount: p.vocabCount,
        topicId: p.topicId ?? null,
      });
    } else if (channel === EVENTS.ReviewReminder) {
      this.server.to(room(payload.userId)).emit("review-reminder", {});
    }
  }

  onModuleDestroy(): void {
    this.sub.disconnect();
  }
}
