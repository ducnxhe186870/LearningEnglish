import { Module } from "@nestjs/common";
import { AuthProxyController } from "./auth-proxy.controller";
import { LearningProxyController } from "./learning-proxy.controller";
import { ProxyService } from "./proxy.service";
import { UploadProxyController } from "./upload-proxy.controller";

/** Reverse-proxy layer: forwards externally-exposed routes to internal services. */
@Module({
  controllers: [AuthProxyController, UploadProxyController, LearningProxyController],
  providers: [ProxyService],
})
export class ProxyModule {}
