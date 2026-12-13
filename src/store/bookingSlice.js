import { createSlice } from "@reduxjs/toolkit";
import { generatePin } from "../utils/security.js";
import { isLive } from "../services/api.js";

export const HOLD_MS = 10 * 60 * 1000;

const initialState = {
  passenger: "",
  contact: "",
  routeId: "BX-101",
  seats: 1,
  passengerType: "regular",
  idNumber: "",
  savedTickets: isLive ? [] : [
    {
      ticketNo: "TKT-24081",
      passenger: "Sample Passenger",
      contact: "09170000000",
      routeId: "BX-101",
      seats: 1,
      passengerType: "regular",
      idNumber: "",
      total: 80,
      discount: 0,
      pin: "4821",
      status: "Confirmed",
      createdAt: 0,
      holdExpiresAt: null
    }
  ]
};

const bookingSlice = createSlice({
  name: "booking",
  initialState,
  reducers: {
    updateDraft(state, action) {
      Object.assign(state, action.payload);
    },
    submitBooking: {
      reducer(state, action) {
        const { breakdown, now, ticketNo, pin } = action.payload;
        state.savedTickets.unshift({
          ticketNo,
          passenger: state.passenger.trim(),
          contact: state.contact.trim(),
          routeId: state.routeId,
          seats: Number(state.seats),
          passengerType: state.passengerType,
          idNumber: state.idNumber.trim(),
          total: breakdown.total,
          discount: breakdown.discount,
          pin,
          status: "Pending payment",
          createdAt: now,
          holdExpiresAt: now + HOLD_MS
        });
        state.passenger = "";
        state.contact = "";
        state.seats = 1;
        state.passengerType = "regular";
        state.idNumber = "";
      },
      prepare(breakdown) {
        return {
          payload: {
            breakdown,
            now: Date.now(),
            ticketNo: `TKT-${Math.floor(10000 + Math.random() * 89999)}`,
            pin: generatePin()
          }
        };
      }
    },
    payTicket(state, action) {
      const ticket = state.savedTickets.find((t) => t.ticketNo === action.payload);
      if (ticket && ticket.status === "Pending payment") {
        ticket.status = "Confirmed";
        ticket.holdExpiresAt = null;
      }
    },
    cancelTicket(state, action) {
      const ticket = state.savedTickets.find((t) => t.ticketNo === action.payload);
      if (ticket && ["Pending payment", "Confirmed"].includes(ticket.status)) {
        ticket.status = "Cancelled";
        ticket.holdExpiresAt = null;
      }
    },
    boardPassenger(state, action) {
      const { ticketNo, idChecked } = action.payload;
      const ticket = state.savedTickets.find((t) => t.ticketNo === ticketNo);
      if (ticket && ticket.status === "Confirmed") {
        ticket.status = "Boarded";
        // Discounted passenger who cannot show a valid ID pays the discount back at boarding.
        ticket.balanceDue = ticket.discount > 0 && !idChecked ? ticket.discount : 0;
      }
    },
    markPassengerNoShow(state, action) {
      const ticket = state.savedTickets.find((t) => t.ticketNo === action.payload);
      if (ticket && ticket.status === "Confirmed") ticket.status = "Passenger no-show";
    },
    reportDriverNoShow(state, action) {
      const ticket = state.savedTickets.find((t) => t.ticketNo === action.payload.ticketNo);
      if (ticket && ticket.status === "Confirmed") {
        ticket.status = "Refunded";
        ticket.refund = ticket.total;
        ticket.refundReason = "Driver did not pick up the passenger";
      }
    },
    expireHolds(state, action) {
      state.savedTickets.forEach((t) => {
        if (t.status === "Pending payment" && t.holdExpiresAt && t.holdExpiresAt < action.payload) {
          t.status = "Expired";
        }
      });
    }
  }
});

export const { updateDraft, submitBooking, payTicket, cancelTicket, expireHolds, boardPassenger, markPassengerNoShow, reportDriverNoShow } = bookingSlice.actions;
export default bookingSlice.reducer;
