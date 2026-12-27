/* Where an order is. The store is simulated, so 8 minutes pass in 15 seconds, and the app says that time is sped up. */
export type Stage = "placed" | "packed" | "coming" | "delivered";
export const STAGE: Record<Stage, string> = { placed: "Placed", packed: "Packed", coming: "On the way", delivered: "Delivered" };
export const ARRIVES = 15_000;
export const stageOf = (placedAt: number, now: number): Stage => {
  const t = now - placedAt;
  return t >= ARRIVES ? "delivered" : t >= 8000 ? "coming" : t >= 4000 ? "packed" : "placed";
};
