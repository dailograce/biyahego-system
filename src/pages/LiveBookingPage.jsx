import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { apiRequest } from "../services/api.js";
import { fetchRoutes, selectRoute } from "../store/routeSlice.js";
import { savePin } from "../utils/pins.js";

const peso = (value) => `PHP ${Number(value || 0).toFixed(2)}`;

function LiveBookingPage({ user, token }) {
  const dispatch = useDispatch();
  const { items, status, selectedRouteId } = useSelector((state) => state.routes);
  const [seats, setSeats] = useState([]);
  const [discounts, setDiscounts] = useState([]);
  const [methods, setMethods] = useState([]);
  const [seatId, setSeatId] = useState("");
  const [discountId, setDiscountId] = useState("");
  const [methodId, setMethodId] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === "idle") dispatch(fetchRoutes());
  }, [dispatch, status]);

  useEffect(() => {
    Promise.all([apiRequest("/reference/discounts"), apiRequest("/reference/payment-methods")])
      .then(([discountList, methodList]) => {
        setDiscounts(discountList);
        setMethods(methodList);
        setDiscountId(String((discountList.find((d) => d.discount_name === "None") || discountList[0])?.discount_id ?? ""));
        setMethodId(String(methodList[0]?.payment_method_id ?? ""));
      })
      .catch((err) => setError(err.message));
  }, []);

  const trip = items.find((route) => route.id === selectedRouteId);
  const loadSeats = () => {
    if (!trip) return;
    apiRequest(`/trips/${trip.id}/seats`).then(setSeats).catch((err) => setError(err.message));
  };
  useEffect(() => {
    setSeatId("");
    setSeats([]);
    loadSeats();
  }, [trip?.id]);

  const seat = seats.find((s) => String(s.seat_id) === seatId);
  const discount = discounts.find((d) => String(d.discount_id) === discountId);
  const percent = Number(discount?.discount_percent || 0);
  const total = seat?.price == null ? null : Number(seat.price) * (1 - percent / 100);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setResult(null);
    if (!trip) return setError("Select a trip first.");
    if (!seatId) return setError("Choose an available seat.");
    if (!methodId) return setError("Choose a payment method.");
    setBusy(true);
    setError("");
    try {
      const booking = await apiRequest("/bookings", {
        method: "POST",
        token,
        body: JSON.stringify({
          user_id: user.user_id,
          trip_id: trip.id,
          seat_id: Number(seatId),
          discount_id: discountId ? Number(discountId) : undefined,
          payment_method_id: Number(methodId)
        })
      });
      if (booking.boarding_pin) savePin(booking.booking_id, booking.boarding_pin);
      setResult(booking);
      setSeatId("");
      loadSeats();
      dispatch(fetchRoutes());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="booking-layout">
      <form className="booking-form" onSubmit={handleSubmit} noValidate>
        <div className="section-heading">
          <div>
            <p className="eyebrow">Live booking</p>
            <h2>Reserve a seat</h2>
          </div>
        </div>
        {error && <p className="error-message" role="alert"><AlertCircle size={18} aria-hidden="true" /> {error}</p>}
        {result && (
          <div className="success-message" role="status">
            <CheckCircle2 size={18} aria-hidden="true" /> Booking #{result.booking_id} created. Your boarding PIN is <strong>{result.boarding_pin}</strong>. It is shown only once: keep it and show it only to the driver. Pay on the Tickets page to confirm your seat.
          </div>
        )}
        <label>
          Trip
          <select value={selectedRouteId} onChange={(event) => dispatch(selectRoute(Number(event.target.value)))}>
            {items.map((route) => (
              <option key={route.id} value={route.id}>{route.origin} to {route.destination} - {route.departure} ({route.seats} seats left)</option>
            ))}
          </select>
        </label>
        <label>
          Seat
          <select value={seatId} onChange={(event) => setSeatId(event.target.value)}>
            <option value="">Choose a seat</option>
            {seats.filter((s) => s.is_available).map((s) => (
              <option key={s.seat_id} value={s.seat_id}>Seat {s.seat_number} - {s.seat_type} - {peso(s.price)}</option>
            ))}
          </select>
        </label>
        <label>
          Passenger discount
          <select value={discountId} onChange={(event) => setDiscountId(event.target.value)}>
            {discounts.map((d) => (
              <option key={d.discount_id} value={d.discount_id}>{d.discount_name}{Number(d.discount_percent) ? ` (${d.discount_percent}% off)` : ""}</option>
            ))}
          </select>
          {percent > 0 && <span className="field-hint">Bring a valid ID. The driver checks it at boarding.</span>}
        </label>
        <label>
          Payment method
          <select value={methodId} onChange={(event) => setMethodId(event.target.value)}>
            {methods.map((m) => <option key={m.payment_method_id} value={m.payment_method_id}>{m.method_name}</option>)}
          </select>
        </label>
        <button className="primary-button" type="submit" disabled={busy}>{busy ? "Booking..." : "Reserve seat"}</button>
      </form>

      <aside className="fare-panel">
        <p className="eyebrow">Trip summary</p>
        {trip ? (
          <>
            <h3>{trip.destination}</h3>
            <dl>
              <div><dt>Origin</dt><dd>{trip.origin}</dd></div>
              <div><dt>Departure</dt><dd>{trip.departure}</dd></div>
              <div><dt>Vehicle</dt><dd>{trip.vehicle}</dd></div>
              <div><dt>Seat price</dt><dd>{seat ? peso(seat.price) : "Choose a seat"}</dd></div>
              {percent > 0 && <div><dt>Discount</dt><dd>{percent}%</dd></div>}
              <div><dt>Amount to pay</dt><dd><strong>{total == null ? "-" : peso(total)}</strong></dd></div>
            </dl>
          </>
        ) : <p className="notice">No trips available yet.</p>}
      </aside>
    </section>
  );
}

export default LiveBookingPage;
