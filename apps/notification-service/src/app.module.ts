import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { JwtAccessGuard } from "./auth/jwt-access.guard";
import { configuration, validateNotificationEnv } from "./config/configuration";
import { EventSubscriber } from "./events/event-subscriber.service";
import { HealthController } from "./health.controller";
import { MailService } from "./notification/mail.service";
import { NotificationController } from "./notification/notification.controller";
import { NotificationService } from "./notification/notification.service";
import { ReminderScheduler } from "./notification/reminder.scheduler";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateNotificationEnv,
      envFilePath: ["../../.env", ".env"],
    }),
    JwtModule.register({}),
  ],
  controllers: [HealthController, NotificationController],
  providers: [
    NotificationService,
    MailService,
    EventSubscriber,
    ReminderScheduler,
    JwtAccessGuard,
  ],
})
export class AppModule {}
