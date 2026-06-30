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
import { randomUUID } from "node:crypto";
import type { AuthConfig } from "../config/configuration";
import type { LoginDto, RegisterDto } from "./dto";
import { MailService } from "./mail.service";

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_ENDPOINT = "https://www.googleapis.com/oauth2/v3/userinfo";

/** Subset of the Google userinfo response we rely on. */
interface GoogleProfile {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

interface ResetPayload {
  sub: string;
  purpose: string;
}

interface AuthResult {
  user: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
    emailVerified: boolean;
    role: string;
  };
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

    // Send the verification email but never block registration on it.
    await this.sendVerification(user).catch(() => undefined);
    return this.issue(user);
  }

  /** Sign a one-off verify token and email the verification link. */
  private async sendVerification(user: User): Promise<void> {
    const jwtCfg = this.config.getOrThrow<AuthConfig["jwt"]>("jwt");
    const webUrl = this.config.getOrThrow<AuthConfig["webUrl"]>("webUrl");
    const token = await this.jwt.signAsync(
      { sub: user.id, purpose: "verify" },
      { secret: jwtCfg.resetSecret, expiresIn: jwtCfg.verifyTtl },
    );
    const link = `${webUrl}/verify-email?token=${encodeURIComponent(token)}`;
    await this.mail.sendEmailVerification(user.email, link);
  }

  /** Confirm an email-verification token (public endpoint). */
  async verifyEmail(token: string): Promise<{ ok: true }> {
    const jwtCfg = this.config.getOrThrow<AuthConfig["jwt"]>("jwt");
    let payload: ResetPayload;
    try {
      payload = await this.jwt.verifyAsync<ResetPayload>(token, {
        secret: jwtCfg.resetSecret,
      });
    } catch {
      throw new BadRequestException("Liên kết không hợp lệ hoặc đã hết hạn.");
    }
    if (payload.purpose !== "verify") {
      throw new BadRequestException("Liên kết không hợp lệ.");
    }
    await prisma.user
      .update({ where: { id: payload.sub }, data: { emailVerified: true } })
      .catch(() => {
        throw new BadRequestException("Tài khoản không còn tồn tại.");
      });
    return { ok: true };
  }

  /** Re-send the verification email for the signed-in user. */
  async resendVerification(userId: string): Promise<{ ok: true }> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user && !user.emailVerified) {
      await this.sendVerification(user).catch(() => undefined);
    }
    return { ok: true };
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await prisma.user.findUnique({ where: { email: dto.email } });
    // A null passwordHash means an OAuth-only account — reject password login.
    if (
      !user ||
      !user.passwordHash ||
      !(await bcrypt.compare(dto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException("Invalid credentials");
    }
    return this.issue(user);
  }

  // ── Google OAuth (Authorization Code flow) ───────────────────────

  /**
   * Resolve the URL to redirect the browser to: either the Google consent
   * screen, or — if Google isn't configured — back to the login page with an
   * error flag (so a misconfiguration never shows the user a raw 400).
   */
  async googleAuthRedirect(): Promise<string> {
    try {
      return await this.buildGoogleAuthUrl();
    } catch {
      const webUrl = this.config.getOrThrow<AuthConfig["webUrl"]>("webUrl");
      return `${webUrl}/login?error=google`;
    }
  }

  /** Build the Google consent URL with a signed, short-lived state token (CSRF guard). */
  private async buildGoogleAuthUrl(): Promise<string> {
    const google = this.config.getOrThrow<AuthConfig["google"]>("google");
    if (!google.clientId || !google.clientSecret) {
      throw new BadRequestException("Google sign-in is not configured.");
    }
    const jwtCfg = this.config.getOrThrow<AuthConfig["jwt"]>("jwt");
    const state = await this.jwt.signAsync(
      { purpose: "google_oauth", nonce: randomUUID() },
      { secret: jwtCfg.resetSecret, expiresIn: 600 },
    );
    const params = new URLSearchParams({
      client_id: google.clientId,
      redirect_uri: google.redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      access_type: "online",
      prompt: "select_account",
    });
    return `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`;
  }

  /**
   * Resolve the frontend URL to redirect to after Google calls us back. On
   * success the JWT pair + identity ride in the URL **fragment** (never sent to
   * a server, so the tokens don't leak into logs); on any failure we bounce to
   * the login page with an error flag.
   */
  async googleCallbackRedirect(code?: string, state?: string): Promise<string> {
    const webUrl = this.config.getOrThrow<AuthConfig["webUrl"]>("webUrl");
    if (!code || !state) {
      return `${webUrl}/login?error=google`;
    }
    try {
      const result = await this.googleCallback(code, state);
      const frag = new URLSearchParams({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        name: result.user.fullName,
        email: result.user.email,
        emailVerified: String(result.user.emailVerified),
        ...(result.user.avatarUrl ? { avatarUrl: result.user.avatarUrl } : {}),
      });
      return `${webUrl}/auth/callback#${frag.toString()}`;
    } catch {
      return `${webUrl}/login?error=google`;
    }
  }

  /**
   * Validate the state token, exchange the code for a Google profile, upsert the
   * user, and issue our own JWT pair. Throws on any failure.
   */
  private async googleCallback(code: string, state: string): Promise<AuthResult> {
    const google = this.config.getOrThrow<AuthConfig["google"]>("google");
    const jwtCfg = this.config.getOrThrow<AuthConfig["jwt"]>("jwt");

    try {
      const s = await this.jwt.verifyAsync<{ purpose: string }>(state, {
        secret: jwtCfg.resetSecret,
      });
      if (s.purpose !== "google_oauth") throw new Error("bad purpose");
    } catch {
      throw new BadRequestException("Invalid OAuth state.");
    }

    const tokenRes = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: google.clientId,
        client_secret: google.clientSecret,
        redirect_uri: google.redirectUri,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) {
      throw new UnauthorizedException("Google token exchange failed.");
    }
    const { access_token } = (await tokenRes.json()) as { access_token?: string };
    if (!access_token) {
      throw new UnauthorizedException("Google did not return an access token.");
    }

    const profileRes = await fetch(GOOGLE_USERINFO_ENDPOINT, {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!profileRes.ok) {
      throw new UnauthorizedException("Could not load the Google profile.");
    }
    const profile = (await profileRes.json()) as GoogleProfile;
    if (!profile.email) {
      throw new UnauthorizedException("Google account has no email.");
    }

    const user = await this.upsertGoogleUser(profile);
    return this.issue(user);
  }

  /** Link Google to an existing account (matched by email) or create a new one. */
  private async upsertGoogleUser(profile: GoogleProfile): Promise<User> {
    const email = profile.email!;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return prisma.user.update({
        where: { id: existing.id },
        data: {
          emailVerified: true, // Google has already verified this address.
          providerId: existing.providerId ?? profile.sub,
          avatarUrl: existing.avatarUrl ?? profile.picture ?? null,
        },
      });
    }
    return prisma.user.create({
      data: {
        email,
        passwordHash: null,
        fullName: profile.name?.trim() || email.split("@")[0] || "Learner",
        avatarUrl: profile.picture ?? null,
        emailVerified: true,
        provider: "google",
        providerId: profile.sub,
      },
    });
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

  async updateMe(
    userId: string,
    patch: { fullName?: string; avatarUrl?: string | null },
  ): Promise<AuthResult["user"]> {
    try {
      const user = await prisma.user.update({
        where: { id: userId },
        data: {
          ...(patch.fullName !== undefined ? { fullName: patch.fullName } : {}),
          ...(patch.avatarUrl !== undefined ? { avatarUrl: patch.avatarUrl } : {}),
        },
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
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      emailVerified: user.emailVerified,
      role: user.role,
    };
  }
}
