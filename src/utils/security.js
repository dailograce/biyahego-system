export const ACTIVE_STATUSES = ["Pending payment", "Confirmed"];

// 4-digit boarding PIN the driver must confirm. Real systems should generate this on the server.
export function generatePin() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

// Client-side anti-scam / anti-abuse checks. The backend must repeat these rules.
export function checkBookingRisk(draft, tickets) {
  const errors = {};
  const mobile = draft.contact.trim();
  const mine = tickets.filter((t) => t.contact === mobile && ACTIVE_STATUSES.includes(t.status));

  if (/^(\d)\1{10}$/.test(mobile)) {
    errors.contact = "This mobile number looks invalid. Use your real number.";
  } else if (mine.filter((t) => t.status === "Pending payment").length >= 2) {
    errors.contact = "Too many unpaid reservations on this number. Pay or cancel one first.";
  } else if (mine.some((t) => t.routeId === draft.routeId)) {
    errors.routeId = "You already have an active booking on this route.";
  }

  if (draft.passengerType !== "regular" && draft.idNumber.trim().length < 5) {
    errors.idNumber = "Enter your valid ID number to claim the discount.";
  }
  return errors;
}
