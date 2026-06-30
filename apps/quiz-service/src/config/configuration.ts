export interface QuizConfig {
  port: number;
  jwtAccessSecret: string;
  gemini: { apiKey: string; model: string };
  /** "gemini" when an API key is present, otherwise "local" deterministic generation. */
  provider: "gemini" | "local";
}

const num = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const configuration = (): QuizConfig => {
  const apiKey = process.env.GEMINI_API_KEY ?? "";
  return {
    port: num(process.env.PORT_QUIZ, 4005),
    jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? "",
    gemini: { apiKey, model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash" },
    provider: apiKey ? "gemini" : "local",
  };
};

export function validateQuizEnv(config: Record<string, unknown>): Record<string, unknown> {
  const required = ["DATABASE_URL", "JWT_ACCESS_SECRET"];
  const missing = required.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  return config;
}
