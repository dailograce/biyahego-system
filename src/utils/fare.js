// Philippine mandated 20% fare discounts. Only the ID holder's seat is discounted.
export const PASSENGER_TYPES = {
  regular: { label: "Regular", rate: 0, law: "" },
  student: { label: "Student", rate: 0.2, law: "RA 11314 (Student Fare Discount Act)" },
  senior: { label: "Senior Citizen", rate: 0.2, law: "RA 9994 (Expanded Senior Citizens Act)" },
  pwd: { label: "Person with Disability", rate: 0.2, law: "RA 7277 as amended by RA 10754" }
};

export function computeFare(baseFare = 0, seats = 1, type = "regular") {
  const count = Math.max(0, Number(seats) || 0);
  const rate = PASSENGER_TYPES[type]?.rate ?? 0;
  const subtotal = baseFare * count;
  const discount = count > 0 ? Math.round(baseFare * rate * 100) / 100 : 0;
  return { subtotal, discount, total: subtotal - discount, rate };
}
