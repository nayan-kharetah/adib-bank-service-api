import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors";

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const correlationId = req.header("x-correlation-id");

  if (err instanceof AppError) {
    // Don't leak server-side detail (model/internal error strings) on 5xx.
    const exposeDetails = err.status < 500;
    if (!exposeDetails) console.error(`[${correlationId ?? "-"}] ${err.code} (${err.status}):`, err.details);
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(exposeDetails ? { details: err.details } : {}) },
      correlationId,
    });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({ error: { code: "validation_error", message: "Request validation failed", details: err.issues }, correlationId });
  }
  // body-parser failures (malformed JSON, oversized body) are client errors.
  const httpish = err as { type?: string; status?: number; statusCode?: number; expose?: boolean };
  const clientStatus = httpish.status ?? httpish.statusCode;
  if (httpish.expose && typeof clientStatus === "number" && clientStatus >= 400 && clientStatus < 500) {
    const code = httpish.type === "entity.parse.failed" ? "invalid_json" : httpish.type === "entity.too.large" ? "payload_too_large" : "bad_request";
    const message = code === "invalid_json" ? "Request body is not valid JSON" : code === "payload_too_large" ? "Request body exceeds the size limit" : "Bad request";
    return res.status(clientStatus).json({ error: { code, message }, correlationId });
  }
  console.error(`[${correlationId ?? "-"}] adib unhandled error:`, err);
  return res.status(500).json({ error: { code: "internal_error", message: "Internal server error" }, correlationId });
}
