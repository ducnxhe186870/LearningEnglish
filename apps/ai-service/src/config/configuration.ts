export interface S3Config {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  forcePathStyle: boolean;
}

export interface AiConfig {
  port: number;
  redisUrl: string;
  gemini: { apiKey: string; model: string };
  /** "gemini" when an API key is present, otherwise "stub" for local dev. */
  provider: "gemini" | "stub";
  s3: S3Config;
}

const num = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const configuration = (): AiConfig => {
  const apiKey = process.env.GEMINI_API_KEY ?? "";
  return {
    port: num(process.env.PORT_AI, 4003),
    redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
    gemini: { apiKey, model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash" },
    provider: apiKey ? "gemini" : "stub",
    s3: {
      endpoint: process.env.S3_ENDPOINT ?? "http://localhost:9000",
      region: process.env.S3_REGION ?? "auto",
      accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
      bucket: process.env.S3_BUCKET ?? "duancanhan-uploads",
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    },
  };
};

export function validateAiEnv(config: Record<string, unknown>): Record<string, unknown> {
  const required = ["DATABASE_URL", "REDIS_URL"];
  const missing = required.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  return config;
}
