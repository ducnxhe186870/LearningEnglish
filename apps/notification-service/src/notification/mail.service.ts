import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import nodemailer, { type Transporter } from "nodemailer";
import type { NotificationConfig } from "../config/configuration";

/**
 * Sends review-reminder email via SMTP. If SMTP isn't configured it logs
 * instead of throwing, so the in-app notification still works locally.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;
  private readonly webUrl: string;

  constructor(config: ConfigService) {
    const smtp = config.getOrThrow<NotificationConfig["smtp"]>("smtp");
    this.webUrl = config.getOrThrow<NotificationConfig["webUrl"]>("webUrl");
    this.from = smtp.from || smtp.user;
    if (smtp.host && smtp.user && smtp.pass) {
      this.transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.port === 465,
        auth: { user: smtp.user, pass: smtp.pass },
      });
    } else {
      this.transporter = null;
      this.logger.warn("SMTP not configured — reminder emails will be logged, not sent.");
    }
  }

  async sendReviewReminder(to: string, dueCount: number): Promise<void> {
    if (!this.transporter) {
      this.logger.warn(`[mail skipped] review reminder for ${to}: ${dueCount} due`);
      return;
    }
    const link = `${this.webUrl}/study`;
    await this.transporter.sendMail({
      from: this.from || undefined,
      to,
      subject: `Bạn có ${dueCount} thẻ cần ôn hôm nay 📚`,
      text: `Đến giờ ôn tập rồi! Bạn có ${dueCount} thẻ đang chờ. Ôn ngay: ${link}`,
      html: `
        <div style="font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#0f172a">
          <h2 style="margin:0 0 8px">Đến giờ ôn tập 📚</h2>
          <p style="color:#475569;line-height:1.6">Bạn có <b>${dueCount}</b> thẻ đang chờ ôn theo lịch lặp lại ngắt quãng. Ôn đều mỗi ngày để giữ chuỗi streak nhé!</p>
          <p style="text-align:center;margin:24px 0">
            <a href="${link}" style="background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:12px;display:inline-block">Ôn tập ngay</a>
          </p>
        </div>`,
    });
    this.logger.log(`Review reminder email sent to ${to}`);
  }
}
