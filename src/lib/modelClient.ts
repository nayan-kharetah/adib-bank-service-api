import { Errors } from "../errors";
import { trace } from "./log";

// Response shape from the FastAPI model service (POST /score).
export interface ModelScoreResponse {
  probability_of_default: number;
  decision: string; // "Approve" | "Decline"
  threshold: number;
  model_name: string;
  model_version: string;
  explanation?: Array<{ feature?: string; contribution?: number; error?: string }>;
}

/**
 * Call a credit-risk model container to score one application.
 * `serviceHost` is the model host the control plane pinned for this binding.
 */
export async function scoreApplication(opts: {
  serviceHost: string;
  application: Record<string, unknown>;
  correlationId: string;
  timeoutMs?: number;
}): Promise<ModelScoreResponse> {
  const { serviceHost, application, correlationId, timeoutMs = 60_000 } = opts;
  const url = `${serviceHost.replace(/\/$/, "")}/score`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  trace(correlationId, `→ model POST ${url}`);

  let resp: Response;
  try {
    resp = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-correlation-id": correlationId },
      body: JSON.stringify({ data: application }),
      signal: controller.signal,
    });
  } catch (e) {
    trace(correlationId, `← model UNREACHABLE ${url} (${Date.now() - start}ms)`);
    throw Errors.modelError(`Could not reach model at ${url}`, String(e));
  } finally {
    clearTimeout(timer);
  }

  trace(correlationId, `← model ${resp.status} (${Date.now() - start}ms)`);
  const text = await resp.text();
  if (!resp.ok) {
    throw Errors.modelError(`Model returned ${resp.status}`, text);
  }
  return JSON.parse(text) as ModelScoreResponse;
}
