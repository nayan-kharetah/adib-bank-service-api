import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors";

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const correlationId = req.header("x-correlation-id");

  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details }, correlationId });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({ error: { code: "validation_error", message: "Request validation failed", details: err.issues }, correlationId });
  }
  console.error(`[${correlationId ?? "-"}] adib unhandled error:`, err);
  return res.status(500).json({ error: { code: "internal_error", message: "Internal server error" }, correlationId });
}
