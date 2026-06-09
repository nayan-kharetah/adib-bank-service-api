export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const Errors = {
  badRequest: (msg = "Invalid request", details?: unknown) => new AppError(400, "bad_request", msg, details),
  modelError: (msg = "Model scoring failed", details?: unknown) => new AppError(502, "model_error", msg, details),
};
