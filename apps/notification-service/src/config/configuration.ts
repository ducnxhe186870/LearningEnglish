export interface NotificationConfig {
  port: number;
  redisUrl: string;
  jwtAccessSecret: string;
  webUrl: string;
  /** How often (ms) the review-reminder sweep runs. */
  reminderSweepMs: number;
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

export const configuration = (): NotificationConfig => ({
  port: num(process.env.PORT_NOTIFICATION, 4007),
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? "",
  webUrl: process.env.APP_WEB_URL ?? "http://localhost:3009",
  // Default: sweep hourly. The sweep itself dedupes to one reminder per user per day.
  reminderSweepMs: num(process.env.REMINDER_SWEEP_MS, 3_600_000),
  smtp: {
    host: process.env.SMTP_HOST ?? "smtp.gmail.com",
    port: num(process.env.SMTP_PORT, 465),
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
    from: process.env.SMTP_FROM ?? process.env.SMTP_USER ?? "",
  },
});

export function validateNotificationEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const required = ["DATABASE_URL", "REDIS_URL", "JWT_ACCESS_SECRET"];
  const missing = required.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  return config;
}
