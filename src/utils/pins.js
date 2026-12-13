// The server shows a boarding PIN only once, when the booking is created.
// It is kept for this browser session so the passenger can still see it on the Tickets page.
const KEY = "biyahego-pins";
const read = () => {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; }
};
export const savePin = (bookingId, pin) => sessionStorage.setItem(KEY, JSON.stringify({ ...read(), [bookingId]: pin }));
export const getPin = (bookingId) => read()[bookingId];
