// Discount codes. The server applies them, so a visitor cannot invent one or change the value.
// To end an offer, delete its line. The store banner follows this list automatically.
export const promos = [{ code: 'MIREVA10', percent: 10 }];

export const findPromo = (code: string) => promos.find((promo) => promo.code === code);