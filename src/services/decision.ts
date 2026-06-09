import { ModelScoreResponse } from "../lib/modelClient";

export type RiskBand = "LOW" | "MEDIUM" | "HIGH";

// Bank-facing decision response, derived from the raw model output.
export interface BankDecision {
  decision: "APPROVE" | "DECLINE";
  riskBand: RiskBand;
  probabilityOfDefault: number;
  reasonCodes: string[];
  model: { name: string; version: string; threshold: number };
}

// Map probability of default → a coarse risk band. Thresholds are illustrative
// and would normally be policy-configured per product.
function toRiskBand(pd: number): RiskBand {
  if (pd < 0.05) return "LOW";
  if (pd < 0.15) return "MEDIUM";
  return "HIGH";
}

// Turn the model's top feature contributions into stable reason codes.
function toReasonCodes(model: ModelScoreResponse): string[] {
  if (!model.explanation?.length) return [];
  return model.explanation
    .filter((e) => e.feature)
    .slice(0, 5)
    .map((e) => `${(e.contribution ?? 0) >= 0 ? "RISK_UP" : "RISK_DOWN"}:${e.feature}`);
}

export function mapModelToDecision(model: ModelScoreResponse): BankDecision {
  return {
    decision: model.decision.toLowerCase() === "approve" ? "APPROVE" : "DECLINE",
    riskBand: toRiskBand(model.probability_of_default),
    probabilityOfDefault: model.probability_of_default,
    reasonCodes: toReasonCodes(model),
    model: { name: model.model_name, version: model.model_version, threshold: model.threshold },
  };
}
