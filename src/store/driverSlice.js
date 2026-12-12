import { createSlice } from "@reduxjs/toolkit";
import { reportDriverNoShow } from "./bookingSlice.js";

const ORDER = ["Waiting", "Boarding", "Departed", "Completed"];

const driverSlice = createSlice({
  name: "driver",
  initialState: { routeId: "BX-101", tripStatus: {}, strikes: {} },
  reducers: {
    setDriverRoute(state, action) {
      state.routeId = action.payload;
    },
    advanceTrip(state) {
      const current = state.tripStatus[state.routeId] || "Waiting";
      const next = ORDER[ORDER.indexOf(current) + 1];
      if (next) state.tripStatus[state.routeId] = next;
    }
  },
  extraReducers: (builder) => {
    builder.addCase(reportDriverNoShow, (state, action) => {
      const id = action.payload.routeId;
      state.strikes[id] = (state.strikes[id] || 0) + 1;
    });
  }
});

export const { setDriverRoute, advanceTrip } = driverSlice.actions;
export default driverSlice.reducer;
