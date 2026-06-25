import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  const port = Number(process.env.PORT_NOTIFICATION ?? 4007);
  await app.listen(port);
  Logger.log(
    `Notification Service (placeholder) listening on http://localhost:${String(port)}`,
    "Bootstrap",
  );
}

void bootstrap();
