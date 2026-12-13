import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { apiRequest, isLive } from "../services/api.js";

const manilaTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
};

// Converts a backend trip into the route shape used by the cards, booking, and traffic pages.
function mapTrip(trip) {
  const prices = (trip.fares || []).map((fare) => Number(fare.base_fare)).filter((n) => !Number.isNaN(n));
  return {
    id: trip.trip_id,
    code: `TRIP-${trip.trip_id}`,
    routeId: trip.route?.route_id,
    origin: trip.route?.origin ?? "Unknown origin",
    destination: trip.route?.destination ?? "Unknown destination",
    operator: trip.operator ?? "Unknown operator",
    vehicle: trip.vehicle_type ?? "Vehicle",
    plateNumber: trip.plate_number,
    status: trip.trip_status ?? "Scheduled",
    departure: manilaTime(trip.departure_time),
    arrival: manilaTime(trip.arrival_time),
    fare: prices.length ? Math.min(...prices) : "N/A",
    seats: trip.available_seats ?? 0
  };
}

export const fetchRoutes = createAsyncThunk("routes/fetchRoutes", async () => {
  if (isLive) {
    const trips = await apiRequest("/trips");
    if (!Array.isArray(trips)) throw new Error("Unexpected trip data from the server.");
    return trips.map(mapTrip);
  }
  const response = await fetch("/mock-api/routes.json");
  if (!response.ok) {
    throw new Error("Unable to load route schedule.");
  }
  const data = await response.json();
  return data.routes;
});

const routeSlice = createSlice({
  name: "routes",
  initialState: {
    items: [],
    status: "idle",
    error: null,
    selectedRouteId: "BX-101"
  },
  reducers: {
    selectRoute(state, action) {
      state.selectedRouteId = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoutes.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchRoutes.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
        if (!action.payload.some((route) => route.id === state.selectedRouteId) && action.payload.length) {
          state.selectedRouteId = action.payload[0].id;
        }
      })
      .addCase(fetchRoutes.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message;
      });
  }
});

export const { selectRoute } = routeSlice.actions;
export default routeSlice.reducer;
