import { NextFunction, Request, Response } from "express";
import { trace } from "../lib/log";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      correlationId?: string;
    }
  }
}

// Adopt the correlation id main-server sent (x-correlation-id), echo it back on
// the response, and log IN/OUT with timing so the request is traceable here too.
export function correlationLogger(req: Request, res: Response, next: NextFunction) {
  const cid = req.header("x-correlation-id") ?? "no-cid";
  req.correlationId = cid;
  res.setHeader("x-correlation-id", cid);

  const start = Date.now();
  trace(cid, `IN  ${req.method} ${req.path}`);
  res.on("finish", () => trace(cid, `OUT ${res.statusCode} (${Date.now() - start}ms)`));
  next();
}
