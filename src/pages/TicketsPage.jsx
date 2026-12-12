import { Clock3, QrCode, ShieldCheck, TicketCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { cancelTicket, expireHolds, payTicket } from "../store/bookingSlice.js";
import { PASSENGER_TYPES } from "../utils/fare.js";

const slug = (text) => text.toLowerCase().replace(/\s+/g, "-");

function TicketsPage() {
  const dispatch = useDispatch();
  const tickets = useSelector((state) => state.booking.savedTickets);
  const routes = useSelector((state) => state.routes.items);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      dispatch(expireHolds(current));
    }, 1000);
    return () => clearInterval(timer);
  }, [dispatch]);

  const countdown = (ms) => {
    const left = Math.max(0, Math.ceil((ms - now) / 1000));
    return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  };

  return (
    <section className="stack">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Redux State</p>
          <h2>Saved tickets</h2>
        </div>
        <TicketCheck size={28} aria-hidden="true" />
      </div>

      <div className="ticket-list">
        {tickets.map((ticket) => {
          const route = routes.find((item) => item.id === ticket.routeId);
          return (
            <article className="ticket" key={ticket.ticketNo}>
              <div className="ticket-main">
                <span className="route-id">{ticket.ticketNo}</span>
                <h3>{ticket.passenger}</h3>
                <p>{route ? `${route.origin} to ${route.destination}` : ticket.routeId}</p>
                <p className="ticket-meta">
                  {ticket.seats} seat{ticket.seats > 1 ? "s" : ""} - {PASSENGER_TYPES[ticket.passengerType]?.label} - PHP {ticket.total}
                  {ticket.discount > 0 && ` (saved PHP ${ticket.discount})`}
                </p>
                <span className={`status-badge ${slug(ticket.status)}`}>{ticket.status}</span>

                {ticket.status === "Pending payment" && (
                  <p className="hold-timer"><Clock3 size={16} aria-hidden="true" /> Seat held for {countdown(ticket.holdExpiresAt)}. Unpaid holds are released automatically.</p>
                )}
                {ticket.status === "Confirmed" && (
                  <p className="pin-box"><ShieldCheck size={16} aria-hidden="true" /> Boarding PIN <strong>{ticket.pin}</strong> - show it only to the driver at pickup.</p>
                )}
                {ticket.discount > 0 && ticket.status === "Confirmed" && (
                  <p className="field-hint">Bring your {PASSENGER_TYPES[ticket.passengerType].label} ID. Without it you pay the full fare.</p>
                )}

                <div className="ticket-actions">
                  {ticket.status === "Pending payment" && (
                    <button type="button" className="primary-button" onClick={() => dispatch(payTicket(ticket.ticketNo))}>Pay now (demo)</button>
                  )}
                  {["Pending payment", "Confirmed"].includes(ticket.status) && (
                    <button type="button" className="secondary-button" onClick={() => dispatch(cancelTicket(ticket.ticketNo))}>Cancel</button>
                  )}
                </div>
              </div>
              <div className="qr-box" aria-label="Ticket QR placeholder">
                <QrCode size={52} />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default TicketsPage;
