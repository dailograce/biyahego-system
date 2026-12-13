// Simulated traffic data. A real system would receive GPS pings from the driver app
// and read congestion from a maps/traffic API.
export const TRAFFIC = {
  light: { label: "Light", speed: 35, color: "#0d7c66" },
  moderate: { label: "Moderate", speed: 22, color: "#f5a524" },
  heavy: { label: "Heavy", speed: 10, color: "#b42318" }
};

// Schematic map positions (not real coordinates) inside a 600x340 SVG.
export const ROUTE_PATHS = {
  "BX-101": [[60, 60], [160, 90], [260, 70], [380, 110], [520, 80]],
  "BX-204": [[80, 255], [170, 220], [280, 240], [390, 200], [500, 230]],
  "BX-318": [[60, 165], [170, 155], [300, 145], [420, 170], [540, 150]],
  "BX-412": [[100, 318], [200, 298], [320, 308], [440, 288], [540, 303]]
};

export const pathFor = (route, index) => ROUTE_PATHS[route.id] || Object.values(ROUTE_PATHS)[index % Object.keys(ROUTE_PATHS).length];
export const plateFor = (route, index) => route.plateNumber || PLATES[route.id] || Object.values(PLATES)[index % Object.keys(PLATES).length];

export const PLATES = { "BX-101": "ABC 1234", "BX-204": "KLM 5821", "BX-318": "NPQ 3407", "BX-412": "TUV 9012" };

export function trafficAt(routeIndex, tick) {
  const n = (routeIndex * 7 + Math.floor(tick / 8) * 3) % 10;
  return n < 5 ? "light" : n < 8 ? "moderate" : "heavy";
}

export function pointAt(points, t) {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let remaining = Math.min(Math.max(t, 0), 1) * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i += 1) {
    if (remaining <= lengths[i]) {
      const f = lengths[i] ? remaining / lengths[i] : 0;
      return [points[i][0] + (points[i + 1][0] - points[i][0]) * f, points[i][1] + (points[i + 1][1] - points[i][1]) * f];
    }
    remaining -= lengths[i];
  }
  return points[points.length - 1];
}

export function minutesBetween(dep, arr) {
  const toMin = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  return toMin(arr) - toMin(dep);
}
