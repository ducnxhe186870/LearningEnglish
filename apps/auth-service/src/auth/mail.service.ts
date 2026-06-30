import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import nodemailer, { type Transporter } from "nodemailer";
import type { AuthConfig } from "../config/configuration";

/**
 * Sends transactional email via SMTP (Gmail in dev). If SMTP isn't configured,
 * it logs the link instead of throwing so the auth flow still succeeds locally.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(config: ConfigService) {
    const smtp = config.getOrThrow<AuthConfig["smtp"]>("smtp");
    this.from = smtp.from || smtp.user;
    if (smtp.host && smtp.user && smtp.pass) {
      this.transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.port === 465, // 465 = implicit TLS, 587 = STARTTLS
        auth: { user: smtp.user, pass: smtp.pass },
      });
    } else {
      this.transporter = null;
      this.logger.warn(
        "SMTP not configured (SMTP_USER/SMTP_PASS empty) — reset emails will be logged, not sent.",
      );
    }
  }

  async sendPasswordReset(to: string, link: string): Promise<void> {
    if (!this.transporter) {
      this.logger.warn(`[mail skipped] password reset for ${to}: ${link}`);
      return;
    }
    await this.transporter.sendMail({
      from: this.from || undefined,
      to,
      subject: "Đặt lại mật khẩu LinguistAI",
      text: `Bạn (hoặc ai đó) đã yêu cầu đặt lại mật khẩu. Mở liên kết sau trong 30 phút:\n\n${link}\n\nNếu không phải bạn, hãy bỏ qua email này.`,
      html: `
        <div style="font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#0f172a">
          <h2 style="margin:0 0 8px">Đặt lại mật khẩu</h2>
          <p style="color:#475569;line-height:1.6">Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản LinguistAI. Nhấn nút bên dưới (liên kết hết hạn sau 30 phút):</p>
          <p style="text-align:center;margin:24px 0">
            <a href="${link}" style="background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:12px;display:inline-block">Đặt lại mật khẩu</a>
          </p>
          <p style="color:#94a3b8;font-size:13px;line-height:1.6">Nếu nút không hoạt động, sao chép liên kết:<br><a href="${link}" style="color:#4f46e5">${link}</a></p>
          <p style="color:#94a3b8;font-size:13px">Nếu không phải bạn yêu cầu, hãy bỏ qua email này.</p>
        </div>`,
    });
    this.logger.log(`Password reset email sent to ${to}`);
  }

  async sendEmailVerification(to: string, link: string): Promise<void> {
    if (!this.transporter) {
      this.logger.warn(`[mail skipped] email verification for ${to}: ${link}`);
      return;
    }
    await this.transporter.sendMail({
      from: this.from || undefined,
      to,
      subject: "Xác minh email LinguistAI",
      text: `Chào mừng đến với LinguistAI! Xác minh email của bạn trong 24 giờ:\n\n${link}`,
      html: `
        <div style="font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#0f172a">
          <h2 style="margin:0 0 8px">Xác minh email</h2>
          <p style="color:#475569;line-height:1.6">Cảm ơn bạn đã đăng ký LinguistAI. Nhấn nút bên dưới để xác minh email (liên kết hết hạn sau 24 giờ):</p>
          <p style="text-align:center;margin:24px 0">
            <a href="${link}" style="background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:12px;display:inline-block">Xác minh email</a>
          </p>
          <p style="color:#94a3b8;font-size:13px;line-height:1.6">Nếu nút không hoạt động, sao chép liên kết:<br><a href="${link}" style="color:#4f46e5">${link}</a></p>
        </div>`,
    });
    this.logger.log(`Verification email sent to ${to}`);
  }
}
