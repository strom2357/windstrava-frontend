import { useEffect, useState } from "react";
import { EffortsTable } from "./components/EffortsTable";
import { RiderParamsForm } from "./components/RiderParamsForm";
import type { EffortsPayload, RiderParams } from "./lib/types";
import "./App.css";

const DEFAULT_RIDER: RiderParams = {
  mass_total_kg: 83,
  cda_m2: 0.32,
  crr: 0.005,
  eta_drivetrain: 0.97,
};

const SEGMENT_ID = "old-la-honda";

export default function App() {
  const [data, setData] = useState<EffortsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rider, setRider] = useState<RiderParams>(DEFAULT_RIDER);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/segments/${SEGMENT_ID}/efforts`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((payload: EffortsPayload) => {
        if (!cancelled) setData(payload);
      })
      .catch((e) => {
        if (!cancelled) setError(String(e));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="app">
        <h1>Windstrava</h1>
        <p className="error">Failed to load: {error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="app">
        <h1>Windstrava</h1>
        <p>Loading…</p>
      </div>
    );
  }

  return (
    <div className="app">
      <header>
        <h1>Windstrava</h1>
        <h2>{data.segment.name}</h2>
        <p className="segment-meta">
          {(data.segment.distance_m / 1000).toFixed(2)} km ·{" "}
          {(data.segment.avg_grade * 100).toFixed(1)}% avg grade · bearing{" "}
          {data.segment.bearing_deg}°
        </p>
      </header>
      <main>
        <RiderParamsForm value={rider} onChange={setRider} />
        <EffortsTable
          segment={data.segment}
          efforts={data.efforts}
          rider={rider}
        />
      </main>
    </div>
  );
}
