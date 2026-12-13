# BIYAHEGO

BIYAHEGO is a Butuan City transportation system for route discovery, seat reservation, boarding verification and vehicle traffic monitoring. It connects terminals, campuses, markets, ports and Bancasi Airport, and has two sides: a **passenger** app and a **driver** app. Built for ITE 18 by the Dailo & Duro pair.

This is a front-end prototype. Data lives in the browser (Redux state and a mock JSON file), so refreshing the page resets tickets. See "Limitations and backend plan".

## Tech Stack

- React + Vite, React Router
- Redux Toolkit + React Redux (routes, bookings, driver trips)
- Mock JSON endpoint: `public/mock-api/routes.json`
- Lucide React icons

## Features

**Passenger**
- Sign in as Passenger, browse routes, reserve seats with a validated form
- Fare discounts for students, senior citizens and PWDs
- 10-minute seat hold, payment (demo), cancel, boarding PIN
- Report a driver who did not pick them up and get a refund
- Live vehicle traffic page

**Driver**
- Sign in as Driver, see the assigned route, trip status and passenger manifest
- Open boarding, depart and complete the trip
- Verify each passenger's PIN and ID before boarding
- Mark passengers who never showed up
- Reliability score that drops when passengers report no-shows

**Shared**
- Live Traffic: vehicles move along their routes, colored by light, moderate or heavy traffic, with speed and estimated delay (simulated data)

## How the system handles the key situations

### Scam bookings
1. **Seat hoarding:** a booking is only a 10-minute hold until paid. Unpaid holds expire automatically, and one mobile number can have at most 2 unpaid holds.
2. **Duplicate bookings:** a number cannot hold two active bookings on the same route. Obviously fake numbers (for example 09999999999) are rejected.
3. **Fake tickets:** each paid ticket has a 4-digit boarding PIN known only to the passenger. The driver must type it before the passenger is marked as boarded.
4. **Discount abuse:** a discount needs an ID number, covers only one seat (the ID holder's), and the driver checks the ID at boarding. If no valid ID is shown, the passenger pays the discount back.

These checks run in the browser for the demo. The backend must enforce the same rules, because front-end checks can be bypassed.

### Driver does not pick up the passenger
- The passenger can press **Report driver no-show** when the driver marked the trip as departed without boarding them, or 10 minutes after the scheduled departure.
- The ticket becomes **Refunded** (full amount) and the driver receives a strike. Each strike lowers the reliability score by 15 points; 3 or more strikes show "Account under review".
- Before departing, the driver sees a warning if confirmed passengers were not boarded, so they can mark real no-shows first. This protects honest drivers from false reports.
- Planned for the backend: a dispute review by an admin when the driver disagrees.

### Where is the driver interface, and how does it work?
Choose **Driver** on the sign-in page. The menu then shows **Driver Trips** and **Live Traffic**.
1. Pick the assigned route and press **Open boarding**.
2. For each passenger, enter the 4-digit PIN and press **Verify and board**. If the passenger has a discount, tick "Valid ID shown".
3. Press **Passenger no-show** for anyone who did not arrive.
4. Press **Depart**, then **Complete trip**.

### Student and senior citizen discounts
Yes. The system gives a **20% discount** to students, senior citizens and persons with disabilities, because Philippine law requires it for public transport fares:
- Students: RA 11314 (Student Fare Discount Act)
- Senior citizens: RA 9994 (Expanded Senior Citizens Act)
- Persons with disability: RA 7277, as amended by RA 10754

Discounts are limited to one seat per booking and are verified by ID at boarding, so they cannot be used by someone else. Exact eligibility rules (valid IDs, school days) should follow the laws' implementing rules.

### Vehicle traffic
The **Live Traffic** page shows each vehicle on a schematic map. The line and dot color show the traffic level, the table shows speed and estimated delay, and a banner warns about heavy traffic. The positions and traffic are simulated in this prototype. In the full system, the driver's phone would send GPS location and a traffic service would provide congestion.

## Demo walkthrough (about 5 minutes)

1. Sign in as **Passenger** (any email, password of 6 or more characters).
2. Open **Book**, choose BX-101, set passenger type to **Student**, enter an ID number and save. Show the 20% discount.
3. Open **Tickets**, press **Pay now (demo)**, and note the boarding PIN.
4. Sign out, sign in as **Driver**, open **Driver Trips**, press **Open boarding**, enter the PIN and board the passenger (try a wrong PIN first).
5. For the no-show case: sign in as Passenger, book and pay another trip on a different route, then tick the demo checkbox on Tickets and press **Report driver no-show**. Show the refund, and the driver's reliability score dropping on the driver page.
6. Open **Live Traffic** from either account.

The sample ticket **TKT-24081** on BX-101 is already confirmed with PIN **4821** for a quick driver test.

## Data model (agreed with the backend pair)

```text
Passenger(passenger_id PK, full_name, mobile_number, email, passenger_type, id_number)
Driver(driver_id PK, operator_id FK, full_name, license_number, reliability_score, strike_count)
Operator(operator_id PK, operator_name, contact_number)
Vehicle(vehicle_id PK, operator_id FK, plate_number, vehicle_type, capacity)
Route(route_id PK, origin, destination, service_area, base_fare, estimated_duration)
Trip(trip_id PK, route_id FK, vehicle_id FK, driver_id FK, departure_time, arrival_time, status)
Booking(booking_id PK, passenger_id FK, trip_id FK, seat_count, discount_amount, total_amount, booking_status, boarding_pin, hold_expires_at, created_at)
Ticket(ticket_id PK, booking_id FK, ticket_code, issued_at, ticket_status)
Refund(refund_id PK, booking_id FK, amount, reason, created_at)
VehicleLocation(location_id PK, vehicle_id FK, latitude, longitude, speed, traffic_level, recorded_at)
```

Booking statuses: Pending payment, Confirmed, Boarded, Passenger no-show, Refunded, Cancelled, Expired.

## Limitations and backend plan

- Data resets on refresh because there is no database yet.
- Login is a demo; it accepts any valid-looking email and password.
- Payment is simulated.
- Traffic and vehicle positions are simulated.
- Anti-scam rules and PIN checks must move to the server.

Suggested endpoints for the backend pair:

```text
GET    /api/routes
POST   /api/bookings
PATCH  /api/bookings/:id/pay
PATCH  /api/bookings/:id/board        (driver, requires PIN)
PATCH  /api/bookings/:id/no-show      (driver)
POST   /api/bookings/:id/report-driver-no-show
GET    /api/tickets/:passengerId
GET    /api/trips/:id/manifest        (driver)
POST   /api/vehicles/:id/location     (driver app, GPS)
GET    /api/traffic
```

## Run Locally

```bash
npm install
npm run dev
```

Open the link Vite shows, usually `http://127.0.0.1:5173/`.

## Project Structure

```text
src/
  App.jsx                 navigation and role-based routes
  pages/                  Dashboard, Routes, Book, Tickets, Driver Trips, Live Traffic, Login
  components/             RouteCard, RouteMap, StatCard
  store/                  routeSlice, bookingSlice, driverSlice
  utils/                  fare (discounts), security (booking checks), trip (grace time), traffic (simulation)
public/mock-api/          routes.json
```
