import { Router } from "express";
import { z } from "zod";
import { config } from "../config";
import { scoreApplication } from "../lib/modelClient";
import { mapModelToDecision } from "../services/decision";
import { trace } from "../lib/log";

export const decisionRouter = Router();

// Payload as forwarded by main-server. The control plane has already done auth,
// scope and product-consistency checks; here we own input validation, model
// invocation and audit. (No idempotency cache — every request is scored.)
const forwardedDecision = z.object({
  correlationId: z.string(),
  idempotencyKey: z.string().optional(),
  bankCode: z.string(),
  productCode: z.string(),
  apiVersion: z.string(),
  model: z.object({
    code: z.string(),
    version: z.string(),
    serviceHost: z.string().optional(),
  }),
  application: z.record(z.any()),
});

decisionRouter.post("/internal/decision", async (req, res, next) => {
  try {
    const input = forwardedDecision.parse(req.body);
    const correlationId = input.correlationId;

    // 1. Score via the model the control plane pinned for this binding.
    const serviceHost = input.model.serviceHost ?? config.defaultModelHost;
    const modelResult = await scoreApplication({
      serviceHost,
      application: input.application,
      correlationId,
    });

    // 2. Map model output → bank decision.
    const decision = mapModelToDecision(modelResult);

    const body = {
      correlationId,
      bankCode: input.bankCode,
      productCode: input.productCode,
      decision,
    };

    // 3. Audit (SCAFFOLD: log only; TODO persist application + decision to lp-prisma).
    trace(
      correlationId,
      `decision bank=${input.bankCode} product=${input.productCode} ` +
        `model=${input.model.code}@${input.model.version} → ${decision.decision} (${decision.riskBand}, pd=${decision.probabilityOfDefault})`,
    );

    res.json(body);
  } catch (e) {
    next(e);
  }
});
