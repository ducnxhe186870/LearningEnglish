export interface LearningConfig {
  port: number;
  redisUrl: string;
  jwtAccessSecret: string;
}

const num = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const configuration = (): LearningConfig => ({
  port: num(process.env.PORT_LEARNING, 4004),
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? "",
});

export function validateLearningEnv(config: Record<string, unknown>): Record<string, unknown> {
  const required = ["DATABASE_URL", "REDIS_URL", "JWT_ACCESS_SECRET"];
  const missing = required.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  return config;
}
