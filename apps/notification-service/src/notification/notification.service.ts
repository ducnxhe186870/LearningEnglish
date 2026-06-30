import { ForbiddenException, Injectable, Logger } from "@nestjs/common";
import type { VocabReadyPayload } from "@duancanhan/contracts";
import { type Notification, prisma } from "@duancanhan/database";
import { MailService } from "./mail.service";

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(private readonly mail: MailService) {}

  /** A batch of vocab finished processing — tell the user it's ready to study. */
  async handleVocabReady(payload: VocabReadyPayload): Promise<void> {
    if (payload.vocabCount <= 0) return;
    await prisma.notification.create({
      data: {
        userId: payload.userId,
        type: "vocab_ready",
        title: "Từ vựng đã sẵn sàng",
        content: `Đã trích xuất ${payload.vocabCount} từ mới. Bắt đầu học ngay!`,
      },
    });
    this.logger.log(`vocab_ready notification for user ${payload.userId}`);
  }

  async list(userId: string): Promise<Notification[]> {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  }

  async unreadCount(userId: string): Promise<{ count: number }> {
    const count = await prisma.notification.count({
      where: { userId, isRead: false },
    });
    return { count };
  }

  async markRead(userId: string, id: string): Promise<{ id: string }> {
    const notif = await prisma.notification.findUnique({ where: { id } });
    if (!notif || notif.userId !== userId) {
      throw new ForbiddenException("Notification not found");
    }
    await prisma.notification.update({ where: { id }, data: { isRead: true } });
    return { id };
  }

  async markAllRead(userId: string): Promise<{ ok: true }> {
    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { ok: true };
  }

  /**
   * Find users with cards due for review and, at most once per day per user,
   * create a review-reminder notification + send the reminder email.
   */
  async runReminderSweep(): Promise<void> {
    const now = new Date();
    const todayStart = startOfUtcDay(now);

    // Distinct users who have at least one card due now.
    const dueRows = await prisma.learningProgress.findMany({
      where: { nextReviewDate: { lte: now } },
      select: { userId: true },
      distinct: ["userId"],
    });
    if (dueRows.length === 0) return;

    let sent = 0;
    for (const { userId } of dueRows) {
      // Skip if we already reminded this user today.
      const already = await prisma.notification.findFirst({
        where: {
          userId,
          type: "review_reminder",
          createdAt: { gte: todayStart },
        },
      });
      if (already) continue;

      const dueCount = await prisma.learningProgress.count({
        where: { userId, nextReviewDate: { lte: now } },
      });
      if (dueCount === 0) continue;

      await prisma.notification.create({
        data: {
          userId,
          type: "review_reminder",
          title: "Đến giờ ôn tập",
          content: `Bạn có ${dueCount} thẻ cần ôn hôm nay. Giữ vững chuỗi streak nhé!`,
        },
      });

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });
      if (user?.email) {
        await this.mail.sendReviewReminder(user.email, dueCount).catch((err: unknown) => {
          this.logger.error(`reminder email failed for ${user.email}: ${String(err)}`);
        });
      }
      sent++;
    }
    if (sent > 0) this.logger.log(`Review reminder sweep created ${sent} reminders`);
  }
}
