export interface S3Config {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  forcePathStyle: boolean;
}

export interface UploadConfig {
  port: number;
  redisUrl: string;
  jwtAccessSecret: string;
  maxUploadBytes: number;
  s3: S3Config;
}

const num = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const configuration = (): UploadConfig => ({
  port: num(process.env.PORT_UPLOAD, 4002),
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? "",
  maxUploadBytes: num(process.env.MAX_UPLOAD_BYTES, 10_485_760),
  s3: {
    endpoint: process.env.S3_ENDPOINT ?? "http://localhost:9000",
    region: process.env.S3_REGION ?? "auto",
    accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
    bucket: process.env.S3_BUCKET ?? "duancanhan-uploads",
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
  },
});

export function validateUploadEnv(config: Record<string, unknown>): Record<string, unknown> {
  const required = [
    "JWT_ACCESS_SECRET",
    "DATABASE_URL",
    "REDIS_URL",
    "S3_ACCESS_KEY_ID",
    "S3_SECRET_ACCESS_KEY",
  ];
  const missing = required.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  return config;
}
