import { Module } from "@nestjs/common";
import { RealtimeGateway } from "./realtime.gateway";

/** WebSocket layer: relays Redis domain events to authenticated user sockets. */
@Module({
  providers: [RealtimeGateway],
})
export class RealtimeModule {}
