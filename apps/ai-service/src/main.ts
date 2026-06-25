import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import type { AiConfig } from "./config/configuration";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  app.enableShutdownHooks();

  const port = config.getOrThrow<number>("port");
  await app.listen(port);
  const provider = config.getOrThrow<AiConfig["provider"]>("provider");
  Logger.log(`AI Service listening on http://localhost:${port} (provider: ${provider})`, "Bootstrap");
}

void bootstrap();
