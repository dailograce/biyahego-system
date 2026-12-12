// Today's timestamp for a "HH:MM" departure.
export function departureTimestamp(hhmm, nowMs) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(nowMs);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

export const GRACE_MINUTES = 10;
export function graceElapsed(hhmm, nowMs) {
  return nowMs >= departureTimestamp(hhmm, nowMs) + GRACE_MINUTES * 60000;
}
