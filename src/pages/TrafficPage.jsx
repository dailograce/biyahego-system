import { Activity, AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchRoutes } from "../store/routeSlice.js";
import { PLATES, ROUTE_PATHS, TRAFFIC, minutesBetween, pointAt, trafficAt } from "../utils/traffic.js";

function TrafficPage() {
  const dispatch = useDispatch();
  const { items, status } = useSelector((state) => state.routes);
  const [tick, setTick] = useState(0);
  const [progress, setProgress] = useState({});

  useEffect(() => {
    if (status === "idle") dispatch(fetchRoutes());
  }, [dispatch, status]);

  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const routes = items.filter((route) => ROUTE_PATHS[route.id]);

  useEffect(() => {
    setProgress((previous) => {
      const next = { ...previous };
      routes.forEach((route, index) => {
        const speed = TRAFFIC[trafficAt(index, tick)].speed;
        const value = (previous[route.id] ?? index * 0.2) + speed / 3000;
        next[route.id] = value > 1 ? 0 : value;
      });
      return next;
    });
  }, [tick, items]);

  const rows = routes.map((route, index) => {
    const key = trafficAt(index, tick);
    const level = TRAFFIC[key];
    const duration = minutesBetween(route.departure, route.arrival);
    return {
      route, key, level,
      delay: Math.round(duration * (TRAFFIC.light.speed / level.speed - 1)),
      position: pointAt(ROUTE_PATHS[route.id], progress[route.id] ?? index * 0.2)
    };
  });
  const heavy = rows.filter((row) => row.key === "heavy");

  return (
    <section className="stack">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Vehicle Tracking</p>
          <h2>Live vehicle traffic</h2>
        </div>
        <Activity size={28} aria-hidden="true" />
      </div>

      {heavy.length > 0 && (
        <p className="error-message" role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          Heavy traffic on {heavy.map((row) => `${row.route.id} (about +${row.delay} min)`).join(", ")}. Consider another route or time.
        </p>
      )}

      <div className="traffic-map">
        <svg viewBox="0 0 600 340" role="img" aria-label="Schematic map of vehicles on Butuan City routes, colored by traffic level">
          {rows.map(({ route, level, position }) => {
            const points = ROUTE_PATHS[route.id];
            return (
              <g key={route.id}>
                <polyline points={points.map((p) => p.join(",")).join(" ")} fill="none" stroke={level.color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.55" />
                <text x={points[0][0]} y={points[0][1] - 12} fontSize="12" fill="#14213d" fontWeight="700">{route.id}</text>
                <circle cx={position[0]} cy={position[1]} r="9" fill={level.color} stroke="#fff" strokeWidth="3" />
                <text x={position[0]} y={position[1] - 14} fontSize="10" textAnchor="middle" fill="#14213d">{PLATES[route.id]}</text>
              </g>
            );
          })}
        </svg>
        <ul className="traffic-legend" aria-label="Traffic legend">
          {Object.entries(TRAFFIC).map(([key, level]) => (
            <li key={key}><span style={{ background: level.color }} /> {level.label} (~{level.speed} km/h)</li>
          ))}
        </ul>
      </div>

      <div className="table-wrap">
        <table className="traffic-table">
          <thead>
            <tr><th>Vehicle</th><th>Route</th><th>Speed</th><th>Traffic</th><th>Estimated delay</th></tr>
          </thead>
          <tbody>
            {rows.map(({ route, key, level, delay }) => (
              <tr key={route.id}>
                <td>{PLATES[route.id]}<small>{route.vehicle}</small></td>
                <td>{route.id}<small>{route.origin} to {route.destination}</small></td>
                <td>{level.speed} km/h</td>
                <td><span className={`status-badge ${key}`}>{level.label}</span></td>
                <td>{delay > 0 ? `+${delay} min` : "On schedule"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="field-hint">Demo data: positions and traffic are simulated. In the full system, the driver's phone sends GPS location and a traffic service supplies congestion.</p>
    </section>
  );
}

export default TrafficPage;
