import { AlertCircle, RefreshCw, ShieldCheck, TicketCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../services/api.js";
import { getPin } from "../utils/pins.js";

const BADGE = { Pending: "pending-payment" };
const slug = (text) => BADGE[text] || text.toLowerCase().replace(/\s+/g, "-");
const fmt = (value) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

function LiveTicketsPage({ token }) {
  const [bookings, setBookings] = useState([]);
  const [lookups, setLookups] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [list, bookingStatuses, paymentStatuses] = await Promise.all([
        apiRequest("/bookings", { token }),
        apiRequest("/reference/booking-statuses"),
        apiRequest("/reference/payment-statuses")
      ]);
      setBookings(list);
      setLookups({
        cancelled: bookingStatuses.find((s) => s.status_name === "Cancelled")?.booking_status_id,
        paid: paymentStatuses.find((s) => s.status_name === "Paid")?.payment_status_id
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const act = async (label, request) => {
    setMessage("");
    setError("");
    try {
      await request();
      setMessage(label);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="stack">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Live tickets</p>
          <h2>My bookings</h2>
        </div>
        <button type="button" className="secondary-button" onClick={load} disabled={loading}><RefreshCw size={17} aria-hidden="true" /> {loading ? "Refreshing..." : "Refresh"}</button>
      </div>
      {error && <p className="error-message" role="alert"><AlertCircle size={18} aria-hidden="true" /> {error}</p>}
      {message && <p className="success-message" role="status">{message}</p>}
      {!loading && bookings.length === 0 && !error && <p className="notice">You have no bookings yet.</p>}

      <div className="ticket-list">
        {bookings.map((b) => {
          const state = b.booking_status?.status_name ?? "Unknown";
          const paid = b.payment?.payment_status?.status_name ?? "Unpaid";
          const pin = getPin(b.booking_id);
          return (
            <article className="ticket" key={b.booking_id}>
              <div className="ticket-main">
                <span className="route-id">BOOKING-{b.booking_id}</span>
                <h3>{b.trip?.route?.origin} to {b.trip?.route?.destination}</h3>
                <p className="ticket-meta">
                  {b.trip?.departure_time && `${fmt(b.trip.departure_time)} - `}Seat {b.seat?.seat_number} ({b.seat?.seat_type?.type_name}) - PHP {Number(b.payment?.amount ?? 0).toFixed(2)}
                  {b.fare_discount && b.fare_discount.discount_name !== "None" ? ` - ${b.fare_discount.discount_name} discount` : ""}
                </p>
                <span className={`status-badge ${slug(state)}`}>{state}</span> <span className="field-hint">Payment: {paid}</span>
                {pin && ["Pending", "Confirmed"].includes(state) && (
                  <p className="pin-box"><ShieldCheck size={16} aria-hidden="true" /> Boarding PIN <strong>{pin}</strong> - show it only to the driver.</p>
                )}
                {!pin && state === "Confirmed" && <p className="field-hint">The PIN was shown when you booked. If you lost it, ask the operator.</p>}
                <div className="ticket-actions">
                  {state === "Pending" && paid === "Unpaid" && lookups.paid && (
                    <button type="button" className="primary-button" onClick={() => act("Payment recorded.", () => apiRequest(`/payments/${b.payment.payment_id}`, { method: "PUT", token, body: JSON.stringify({ payment_status_id: lookups.paid }) }))}>Pay now</button>
                  )}
                  {["Pending", "Confirmed"].includes(state) && lookups.cancelled && (
                    <button type="button" className="secondary-button" onClick={() => act("Booking cancelled.", () => apiRequest(`/bookings/${b.booking_id}`, { method: "PUT", token, body: JSON.stringify({ booking_status_id: lookups.cancelled }) }))}>Cancel</button>
                  )}
                  {state === "Confirmed" && (
                    <button type="button" className="secondary-button" onClick={() => act("Driver no-show reported. Your refund is being processed.", () => apiRequest(`/bookings/${b.booking_id}/report-driver-no-show`, { method: "POST", token }))}>Report driver no-show</button>
                  )}
                </div>
              </div>
              <div className="qr-box" aria-hidden="true"><TicketCheck size={44} /></div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default LiveTicketsPage;
