/**
 * Fail fast at boot if critical env vars are missing. Runs inside
 * ConfigModule.forRoot({ validate }). Keep this minimal — typed access goes
 * through ConfigService + the `configuration` factory.
 */
const REQUIRED = ["REDIS_URL", "JWT_ACCESS_SECRET"] as const;

export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const missing = REQUIRED.filter((key) => {
    const value = config[key];
    return value === undefined || value === "";
  });

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  return config;
}
