import "reflect-metadata";
import { Logger, ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import helmet from "helmet";
import { AppModule } from "./app.module";
import type { AppConfig } from "./config/configuration";
import { requestIdMiddleware } from "./common/request-id.middleware";

async function bootstrap(): Promise<void> {
  // Disable body parsing: the Gateway is a pure reverse proxy and pipes the raw
  // request stream downstream. This keeps file uploads streaming (never buffered
  // in the Gateway) and makes JSON/multipart forwarding uniform.
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const config = app.get(ConfigService);

  // Correlation id on every request (before anything else).
  app.use(requestIdMiddleware);

  // Security headers (anti-XSS, clickjacking, etc.).
  app.use(helmet());

  app.enableCors({
    origin: config.getOrThrow<AppConfig["corsOrigins"]>("corsOrigins"),
    credentials: true,
  });

  app.setGlobalPrefix("api");

  // Reject unknown/invalid payloads before they reach any handler.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableShutdownHooks();

  const port = config.getOrThrow<number>("port");
  await app.listen(port);
  Logger.log(`API Gateway listening on http://localhost:${port}/api`, "Bootstrap");
}

void bootstrap();
