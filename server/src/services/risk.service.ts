export type RiskFacts = {
  totalCents: number;
  address: string;
  pastOrders: number;
  pastFailed: number; // cancelled or returned
  ordersLastDay: number;
};

export const RISK_LIMIT = 50;

// Simple, explainable rules. Tune the numbers using your sellers' real results.
export function scoreRisk(facts: RiskFacts) {
  let score = 0;
  const reasons: string[] = [];
  const add = (points: number, reason: string) => {
    score += points;
    reasons.push(reason);
  };

  if (facts.pastFailed > 0) add(Math.min(facts.pastFailed * 40, 80), 'Refused or cancelled before');
  if (facts.pastOrders === 0) add(20, 'First order from this phone');
  if (facts.totalCents >= 10_000) add(30, 'Order of $100 or more');
  if (facts.address.length < 20) add(20, 'Very short address');
  if (facts.ordersLastDay >= 3) add(40, 'Many orders in 24 hours');

  return { score: Math.min(score, 100), reasons, needsConfirmation: score >= RISK_LIMIT };
}