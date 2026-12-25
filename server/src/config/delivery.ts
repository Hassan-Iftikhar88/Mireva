// Delivery fees in US cents. The server calculates the fee; the store only displays it.
export const delivery = {
  freeFromCents: 7000, // free from $70, counted after any discount
  tiers: [
    { maxItems: 2, cents: 600 },
    { maxItems: 4, cents: 750 },
  ],
  otherCents: 900, // 5 items or more
};

export function deliveryFee(goodsCents: number, itemCount: number) {
  if (goodsCents >= delivery.freeFromCents) return 0;
  return delivery.tiers.find((tier) => itemCount <= tier.maxItems)?.cents ?? delivery.otherCents;
}