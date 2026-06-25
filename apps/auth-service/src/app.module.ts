import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth/auth.controller";
import { AuthService } from "./auth/auth.service";
import { JwtAccessGuard } from "./auth/jwt-access.guard";
import { configuration, validateAuthEnv } from "./config/configuration";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateAuthEnv,
      envFilePath: ["../../.env", ".env"],
    }),
    // Secrets are passed per-sign/verify call (access vs refresh differ).
    JwtModule.register({}),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAccessGuard],
})
export class AppModule {}
