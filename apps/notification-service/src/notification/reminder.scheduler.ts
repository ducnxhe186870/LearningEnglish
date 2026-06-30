import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { NotificationConfig } from "../config/configuration";
import { NotificationService } from "./notification.service";

/**
 * Lightweight in-process scheduler for review reminders. Avoids an extra
 * dependency (@nestjs/schedule): a simple interval runs the sweep, which
 * itself dedupes to one reminder per user per day.
 */
@Injectable()
export class ReminderScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReminderScheduler.name);
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly intervalMs: number;

  constructor(
    config: ConfigService,
    private readonly notifications: NotificationService,
  ) {
    this.intervalMs = config.getOrThrow<NotificationConfig["reminderSweepMs"]>(
      "reminderSweepMs",
    );
  }

  onModuleInit(): void {
    // Run shortly after boot, then on a fixed interval.
    setTimeout(() => void this.sweep(), 15_000);
    this.timer = setInterval(() => void this.sweep(), this.intervalMs);
    this.logger.log(`Review-reminder sweep scheduled every ${this.intervalMs}ms`);
  }

  private async sweep(): Promise<void> {
    try {
      await this.notifications.runReminderSweep();
    } catch (err) {
      this.logger.error(`Reminder sweep failed: ${String(err)}`);
    }
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }
}
