/** Strongly-typed application config assembled from environment variables. */
export interface AppConfig {
  port: number;
  corsOrigins: string[] | true;
  redisUrl: string;
  cacheTtlMs: number;
  jwtAccessSecret: string;
  throttle: { ttlMs: number; limit: number };
  services: {
    auth: string;
    upload: string;
    learning: string;
    quiz: string;
    notification: string;
  };
}

const num = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const configuration = (): AppConfig => ({
  port: num(process.env.PORT_GATEWAY, 4000),
  // Comma-separated allow-list; `true` reflects the request origin (dev only).
  corsOrigins: process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(",") : true,
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  cacheTtlMs: num(process.env.CACHE_TTL_MS, 30_000),
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? "",
  throttle: {
    ttlMs: num(process.env.THROTTLE_TTL_MS, 60_000),
    limit: num(process.env.THROTTLE_LIMIT, 100),
  },
  services: {
    auth: process.env.AUTH_SERVICE_URL ?? `http://localhost:${process.env.PORT_AUTH ?? "4001"}`,
    upload:
      process.env.UPLOAD_SERVICE_URL ?? `http://localhost:${process.env.PORT_UPLOAD ?? "4002"}`,
    learning:
      process.env.LEARNING_SERVICE_URL ?? `http://localhost:${process.env.PORT_LEARNING ?? "4004"}`,
    quiz:
      process.env.QUIZ_SERVICE_URL ?? `http://localhost:${process.env.PORT_QUIZ ?? "4005"}`,
    notification:
      process.env.NOTIFICATION_SERVICE_URL ??
      `http://localhost:${process.env.PORT_NOTIFICATION ?? "4007"}`,
  },
});
