// Correlation-aware logging for the ADIB bank-api. Same correlation id as
// main-server (propagated via the x-correlation-id header), so logs line up.
export function trace(correlationId: string | undefined, event: string): void {
  console.log(`[${correlationId ?? "-"}] adib  ${event}`);
}
