import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { prisma, type User } from "@duancanhan/database";
import * as bcrypt from "bcryptjs";
import type { AuthConfig } from "../config/configuration";
import type { LoginDto, RegisterDto } from "./dto";
import { MailService } from "./mail.service";

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

interface ResetPayload {
  sub: string;
  purpose: string;
}

interface AuthResult {
  user: { id: string; email: string; fullName: string; role: string };
  accessToken: string;
  refreshToken: string;
}

const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const existing = await prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException("Email already registered");
    }

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = await prisma.user.create({
      data: { email: dto.email, passwordHash, fullName: dto.fullName },
    });

    return this.issue(user);
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException("Invalid credentials");
    }
    return this.issue(user);
  }

  async refresh(refreshToken: string): Promise<AuthResult> {
    const jwtCfg = this.config.getOrThrow<AuthConfig["jwt"]>("jwt");
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret: jwtCfg.refreshSecret,
      });
    } catch {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      throw new UnauthorizedException("User no longer exists");
    }
    return this.issue(user);
  }

  async me(userId: string): Promise<AuthResult["user"]> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException("User no longer exists");
    }
    return this.toPublic(user);
  }

  async updateMe(userId: string, fullName: string): Promise<AuthResult["user"]> {
    try {
      const user = await prisma.user.update({
        where: { id: userId },
        data: { fullName },
      });
      return this.toPublic(user);
    } catch {
      throw new UnauthorizedException("User no longer exists");
    }
  }

  /**
   * Email a password-reset link. Always resolves with { ok: true } regardless of
   * whether the email exists, so we never leak which addresses are registered.
   */
  async forgotPassword(email: string): Promise<{ ok: true }> {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const jwtCfg = this.config.getOrThrow<AuthConfig["jwt"]>("jwt");
      const webUrl = this.config.getOrThrow<AuthConfig["webUrl"]>("webUrl");
      const token = await this.jwt.signAsync(
        { sub: user.id, purpose: "reset" },
        { secret: jwtCfg.resetSecret, expiresIn: jwtCfg.resetTtl },
      );
      const link = `${webUrl}/reset-password?token=${encodeURIComponent(token)}`;
      await this.mail.sendPasswordReset(user.email, link);
    }
    return { ok: true };
  }

  async resetPassword(token: string, password: string): Promise<{ ok: true }> {
    const jwtCfg = this.config.getOrThrow<AuthConfig["jwt"]>("jwt");
    let payload: ResetPayload;
    try {
      payload = await this.jwt.verifyAsync<ResetPayload>(token, {
        secret: jwtCfg.resetSecret,
      });
    } catch {
      throw new BadRequestException("Liên kết không hợp lệ hoặc đã hết hạn.");
    }
    if (payload.purpose !== "reset") {
      throw new BadRequestException("Liên kết không hợp lệ.");
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    try {
      await prisma.user.update({
        where: { id: payload.sub },
        data: { passwordHash },
      });
    } catch {
      throw new BadRequestException("Tài khoản không còn tồn tại.");
    }
    return { ok: true };
  }

  private async issue(user: User): Promise<AuthResult> {
    const jwtCfg = this.config.getOrThrow<AuthConfig["jwt"]>("jwt");
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: jwtCfg.accessSecret,
        expiresIn: jwtCfg.accessTtl,
      }),
      this.jwt.signAsync(payload, {
        secret: jwtCfg.refreshSecret,
        expiresIn: jwtCfg.refreshTtl,
      }),
    ]);

    return { user: this.toPublic(user), accessToken, refreshToken };
  }

  private toPublic(user: User): AuthResult["user"] {
    return { id: user.id, email: user.email, fullName: user.fullName, role: user.role };
  }
}
