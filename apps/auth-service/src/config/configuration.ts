export interface AuthConfig {
  port: number;
  jwt: {
    accessSecret: string;
    refreshSecret: string;
    accessTtl: number;
    refreshTtl: number;
    resetSecret: string;
    resetTtl: number;
    verifyTtl: number;
  };
  webUrl: string;
  google: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
  };
  smtp: {
    host: string;
    port: number;
    user: string;
    pass: string;
    from: string;
  };
}

const num = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const configuration = (): AuthConfig => ({
  port: num(process.env.PORT_AUTH, 4001),
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? "",
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? "",
    accessTtl: num(process.env.JWT_ACCESS_TTL, 900),
    refreshTtl: num(process.env.JWT_REFRESH_TTL, 604_800),
    // Dedicated secret for password-reset tokens; falls back to the access secret.
    resetSecret:
      process.env.JWT_RESET_SECRET ?? process.env.JWT_ACCESS_SECRET ?? "",
    resetTtl: num(process.env.JWT_RESET_TTL, 1_800), // 30 minutes
    verifyTtl: num(process.env.JWT_VERIFY_TTL, 86_400), // 24 hours
  },
  // Where the reset link points (the frontend). Defaults to local dev port.
  webUrl: process.env.APP_WEB_URL ?? "http://localhost:3009",
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    // Must EXACTLY match an Authorized redirect URI in the Google Cloud console.
    // Points at the gateway callback (the only externally-exposed service).
    redirectUri:
      process.env.GOOGLE_REDIRECT_URI ??
      "http://localhost:4000/api/auth/google/callback",
  },
  smtp: {
    host: process.env.SMTP_HOST ?? "smtp.gmail.com",
    port: num(process.env.SMTP_PORT, 465),
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
    from: process.env.SMTP_FROM ?? process.env.SMTP_USER ?? "",
  },
});

export function validateAuthEnv(config: Record<string, unknown>): Record<string, unknown> {
  const required = ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET", "DATABASE_URL"];
  const missing = required.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  return config;
}
