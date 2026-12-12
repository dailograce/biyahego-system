import { AlertTriangle, UserX } from "lucide-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { boardPassenger, markPassengerNoShow } from "../store/bookingSlice.js";
import { advanceTrip, setDriverRoute } from "../store/driverSlice.js";
import { fetchRoutes } from "../store/routeSlice.js";
import { PASSENGER_TYPES } from "../utils/fare.js";

const NEXT_LABEL = { Waiting: "Open boarding", Boarding: "Depart", Departed: "Complete trip" };
const SHOWN = ["Confirmed", "Boarded", "Passenger no-show", "Refunded"];

function DriverPage() {
  const dispatch = useDispatch();
  const { routeId, tripStatus, strikes } = useSelector((state) => state.driver);
  const { items, status } = useSelector((state) => state.routes);
  const tickets = useSelector((state) => state.booking.savedTickets);
  const [pins, setPins] = useState({});
  const [idOk, setIdOk] = useState({});
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (status === "idle") dispatch(fetchRoutes());
  }, [dispatch, status]);

  const trip = tripStatus[routeId] || "Waiting";
  const manifest = tickets.filter((t) => t.routeId === routeId && SHOWN.includes(t.status));
  const waiting = manifest.filter((t) => t.status === "Confirmed").length;
  const boarded = manifest.filter((t) => t.status === "Boarded").length;
  const strikeCount = strikes[routeId] || 0;
  const score = Math.max(0, 100 - strikeCount * 15);

  const verify = (ticket) => {
    if ((pins[ticket.ticketNo] || "").trim() !== ticket.pin) {
      setErrors((e) => ({ ...e, [ticket.ticketNo]: "Wrong PIN. Do not board this passenger." }));
      return;
    }
    setErrors((e) => ({ ...e, [ticket.ticketNo]: "" }));
    dispatch(boardPassenger({ ticketNo: ticket.ticketNo, idChecked: Boolean(idOk[ticket.ticketNo]) }));
  };

  return (
    <section className="stack">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Driver Interface</p>
          <h2>My trip and passenger manifest</h2>
        </div>
      </div>

      <label className="driver-route">
        Assigned route
        <select value={routeId} onChange={(event) => dispatch(setDriverRoute(event.target.value))}>
          {items.map((r) => <option key={r.id} value={r.id}>{r.id}: {r.origin} to {r.destination} ({r.departure})</option>)}
        </select>
      </label>

      <div className="stats-grid">
        <div className="stat-card"><div><p>Trip status</p><strong>{trip}</strong></div></div>
        <div className="stat-card"><div><p>Waiting / boarded</p><strong>{waiting} / {boarded}</strong></div></div>
        <div className="stat-card"><div><p>Reliability score</p><strong>{score}</strong><span>{strikeCount} no-show report(s)</span></div></div>
      </div>

      {strikeCount >= 3 && (
        <p className="error-message" role="alert"><AlertTriangle size={18} aria-hidden="true" /> Account under review: 3 or more passenger no-show reports.</p>
      )}
      {trip === "Departed" && waiting > 0 && (
        <p className="error-message" role="alert"><AlertTriangle size={18} aria-hidden="true" /> {waiting} confirmed passenger(s) were not boarded. Mark them as no-show if they never came, or they can report you and get a refund.</p>
      )}

      {trip !== "Completed" && (
        <button className="primary-button" type="button" onClick={() => dispatch(advanceTrip())}>{NEXT_LABEL[trip]}</button>
      )}
      {trip === "Waiting" && <p className="field-hint">Open boarding before you can verify passengers.</p>}

      <div className="ticket-list">
        {manifest.length === 0 && <p className="notice">No paid bookings for this trip yet.</p>}
        {manifest.map((t) => (
          <article className="ticket" key={t.ticketNo}>
            <div className="ticket-main">
              <span className="route-id">{t.ticketNo}</span>
              <h3>{t.passenger}</h3>
              <p className="ticket-meta">{t.seats} seat(s) - {PASSENGER_TYPES[t.passengerType]?.label}{t.discount > 0 && ` - check ID ${t.idNumber}`}</p>
              <span className={`status-badge ${t.status.toLowerCase().replace(/\s+/g, "-")}`}>{t.status}</span>
              {t.balanceDue > 0 && <p className="hold-timer">Collect PHP {t.balanceDue} (no valid ID).</p>}

              {t.status === "Confirmed" && (
                <div className="driver-actions">
                  <label>
                    Passenger's boarding PIN
                    <input inputMode="numeric" maxLength={4} value={pins[t.ticketNo] || ""} onChange={(event) => setPins({ ...pins, [t.ticketNo]: event.target.value })} />
                  </label>
                  {t.discount > 0 && (
                    <label className="remember-option"><input type="checkbox" checked={Boolean(idOk[t.ticketNo])} onChange={(event) => setIdOk({ ...idOk, [t.ticketNo]: event.target.checked })} /> Valid {PASSENGER_TYPES[t.passengerType].label} ID shown</label>
                  )}
                  {errors[t.ticketNo] && <span className="field-error">{errors[t.ticketNo]}</span>}
                  <div className="ticket-actions">
                    <button type="button" className="primary-button" disabled={trip !== "Boarding"} onClick={() => verify(t)}>Verify and board</button>
                    <button type="button" className="secondary-button" disabled={trip !== "Boarding" && trip !== "Departed"} onClick={() => dispatch(markPassengerNoShow(t.ticketNo))}><UserX size={16} aria-hidden="true" /> Passenger no-show</button>
                  </div>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default DriverPage;
