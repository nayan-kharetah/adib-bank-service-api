function optional(name: string, fallback: string): string {
  const v = process.env[name];
  return v && v.trim() !== "" ? v : fallback;
}

export const config = {
  port: Number(optional("PORT", "4001")),
  bankCode: optional("BANK_CODE", "adib"),
  defaultModelHost: optional("DEFAULT_MODEL_HOST", "http://localhost:8000"),
} as const;
