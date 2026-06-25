import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  const port = Number(process.env.PORT_QUIZ ?? 4005);
  await app.listen(port);
  Logger.log(`Quiz Service (placeholder) listening on http://localhost:${String(port)}`, "Bootstrap");
}

void bootstrap();
