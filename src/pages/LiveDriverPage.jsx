import { AlertCircle, AlertTriangle, RefreshCw, UserX } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../services/api.js";

// Next status the driver can set, using the names the server accepts (PUT /trips/:id/status).
const NEXT = { Scheduled: "Boarding", Waiting: "Boarding", Boarding: "Departed", Departed: "Completed" };
const NEXT_LABEL = { Boarding: "Open boarding", Departed: "Depart", Completed: "Complete trip" };
const slug = (text) => String(text || "").toLowerCase().replace(/\s+/g, "-");
const fmt = (value) => {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
};

// The API docs do not describe response bodies, so these helpers accept the likely field names.
const tripStatusOf = (trip) => trip?.trip_status?.status_name ?? trip?.status ?? "Scheduled";
const tripLabel = (trip) => `${trip.route?.origin ?? "?"} to ${trip.route?.destination ?? "?"}`;
const bookingStatusOf = (b) => b.booking_status?.status_name ?? b.status ?? "Unknown";
const passengerOf = (b) => b.user?.full_name ?? b.passenger?.full_name ?? b.passenger_name ?? b.full_name ?? `Booking ${b.booking_id}`;
const seatOf = (b) => b.seat?.seat_number ?? b.seat_number ?? "";
const discountOf = (b) => {
  const name = b.fare_discount?.discount_name ?? b.discount?.discount_name ?? b.discount_name;
  return name && name !== "None" ? name : "";
};
const paidOf = (b) => b.payment?.payment_status?.status_name ?? b.payment_status ?? "";

function LiveDriverPage({ token }) {
  const [trips, setTrips] = useState([]);
  const [tripId, setTripId] = useState("");
  const [manifest, setManifest] = useState([]);
  const [pins, setPins] = useState({});
  const [rowErrors, setRowErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const trip = trips.find((t) => String(t.trip_id) === tripId);
  const status = tripStatusOf(trip);

  const loadTrips = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await apiRequest("/trips/assigned", { token });
      setTrips(list);
      setTripId((current) => (list.some((t) => String(t.trip_id) === current) ? current : String(list[0]?.trip_id ?? "")));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const loadManifest = useCallback(async () => {
    if (!tripId) return setManifest([]);
    try {
      setManifest(await apiRequest(`/trips/${tripId}/manifest`, { token }));
    } catch (err) {
      setManifest([]);
      setError(err.message);
    }
  }, [tripId, token]);

  useEffect(() => { loadTrips(); }, [loadTrips]);
  useEffect(() => { loadManifest(); }, [loadManifest]);

  const run = async (successText, request) => {
    if (busy) return false;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await request();
      setMessage(successText);
      await Promise.all([loadTrips(), loadManifest()]);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const advance = () => {
    const next = NEXT[status];
    if (!next) return;
    run(`Trip status is now ${next}.`, () => apiRequest(`/trips/${tripId}/status`, { method: "PUT", token, body: JSON.stringify({ status_name: next }) }));
  };

  const verify = async (booking) => {
    const id = booking.booking_id;
    const pin = (pins[id] || "").trim();
    if (!/^\d{4}$/.test(pin)) return setRowErrors((e) => ({ ...e, [id]: "Enter the passenger's 4-digit PIN." }));
    setRowErrors((e) => ({ ...e, [id]: "" }));
    // The server checks the PIN. A wrong PIN comes back as an error and the passenger is not boarded.
    try {
      await apiRequest(`/bookings/${id}/verify-boarding`, { method: "POST", token, body: JSON.stringify({ pin }) });
      setPins((p) => ({ ...p, [id]: "" }));
      setMessage(`${passengerOf(booking)} boarded.`);
      setError("");
      await loadManifest();
    } catch (err) {
      setRowErrors((e) => ({ ...e, [id]: err.message }));
    }
  };

  const noShow = (booking) =>
    run(`${passengerOf(booking)} marked as no-show.`, () => apiRequest(`/bookings/${booking.booking_id}/report-passenger-no-show`, { method: "POST", token }));

  const confirmed = manifest.filter((b) => bookingStatusOf(b) === "Confirmed");
  const boarded = manifest.filter((b) => bookingStatusOf(b) === "Boarded");
  const canVerify = status === "Boarding";
  const canNoShow = status === "Boarding" || status === "Departed";

  return (
    <section className="stack">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Driver Interface</p>
          <h2>My trip and passenger manifest</h2>
        </div>
        <button type="button" className="secondary-button" onClick={() => { loadTrips(); loadManifest(); }} disabled={loading || busy}>
          <RefreshCw size={17} aria-hidden="true" /> Refresh
        </button>
      </div>

      {error && <p className="error-message" role="alert"><AlertCircle size={18} aria-hidden="true" /> {error}</p>}
      {message && <p className="success-message" role="status">{message}</p>}
      {!loading && trips.length === 0 && !error && <p className="notice">No trips are assigned to you yet. Ask an admin to assign you to a trip.</p>}

      {trips.length > 0 && (
        <>
          <label className="driver-route">
            Assigned trip
            <select value={tripId} onChange={(event) => setTripId(event.target.value)}>
              {trips.map((t) => (
                <option key={t.trip_id} value={t.trip_id}>
                  {tripLabel(t)}{t.departure_time ? ` (${fmt(t.departure_time)})` : ""}
                </option>
              ))}
            </select>
          </label>

          <div className="stats-grid">
            <div className="stat-card"><div><p>Trip status</p><strong>{status}</strong></div></div>
            <div className="stat-card"><div><p>Waiting / boarded</p><strong>{confirmed.length} / {boarded.length}</strong></div></div>
          </div>

          {status === "Departed" && confirmed.length > 0 && (
            <p className="error-message" role="alert"><AlertTriangle size={18} aria-hidden="true" /> {confirmed.length} confirmed passenger(s) were not boarded. Mark them as no-show if they never came, or they can report you and get a refund.</p>
          )}

          {NEXT[status] && (
            <button className="primary-button" type="button" onClick={advance} disabled={busy}>{NEXT_LABEL[NEXT[status]]}</button>
          )}
          {NEXT[status] === "Boarding" && <p className="field-hint">Open boarding before you can verify passengers.</p>}

          <div className="ticket-list">
            {manifest.length === 0 && <p className="notice">No bookings for this trip yet.</p>}
            {manifest.map((b) => {
              const state = bookingStatusOf(b);
              const discount = discountOf(b);
              const paid = paidOf(b);
              return (
                <article className="ticket" key={b.booking_id}>
                  <div className="ticket-main">
                    <span className="route-id">BOOKING-{b.booking_id}</span>
                    <h3>{passengerOf(b)}</h3>
                    <p className="ticket-meta">
                      {seatOf(b) && `Seat ${seatOf(b)}`}
                      {discount && ` - ${discount} discount: check ID at boarding`}
                      {paid && ` - Payment: ${paid}`}
                    </p>
                    <span className={`status-badge ${slug(state)}`}>{state}</span>

                    {state === "Confirmed" && (
                      <div className="driver-actions">
                        <label>
                          Passenger's boarding PIN
                          <input
                            inputMode="numeric"
                            maxLength={4}
                            value={pins[b.booking_id] || ""}
                            onChange={(event) => setPins({ ...pins, [b.booking_id]: event.target.value })}
                          />
                        </label>
                        {rowErrors[b.booking_id] && <span className="field-error">{rowErrors[b.booking_id]}</span>}
                        <div className="ticket-actions">
                          <button type="button" className="primary-button" disabled={!canVerify || busy} onClick={() => verify(b)}>Verify and board</button>
                          <button type="button" className="secondary-button" disabled={!canNoShow || busy} onClick={() => noShow(b)}>
                            <UserX size={16} aria-hidden="true" /> Passenger no-show
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

export default LiveDriverPage;
