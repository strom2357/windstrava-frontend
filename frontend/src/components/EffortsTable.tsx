import { useMemo, useState } from "react";
import type { EnrichedEffort, RiderParams, Segment, Effort } from "../lib/types";
import { windAdjust } from "../lib/windAdjust";
import { formatDate, formatDelta, formatTime, windRelative } from "../lib/format";

type SortKey =
  | "started_at"
  | "time_s"
  | "adjusted_time_s"
  | "delta"
  | "wind_speed_mps"
  | "temp_c";

type SortDir = "asc" | "desc";

type Props = {
  segment: Segment;
  efforts: Effort[];
  rider: RiderParams;
};

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "started_at", label: "Date" },
  { key: "time_s", label: "Raw Time" },
  { key: "adjusted_time_s", label: "Adjusted Time" },
  { key: "delta", label: "Δ" },
  { key: "wind_speed_mps", label: "Wind" },
  { key: "temp_c", label: "Temp" },
];

function compare(a: number | string, b: number | string, dir: SortDir): number {
  if (a < b) return dir === "asc" ? -1 : 1;
  if (a > b) return dir === "asc" ? 1 : -1;
  return 0;
}

export function EffortsTable({ segment, efforts, rider }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("started_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const enriched: EnrichedEffort[] = useMemo(
    () =>
      efforts.map((e) => ({
        ...e,
        adjusted_time_s: windAdjust(e, segment, rider),
      })),
    [efforts, segment, rider],
  );

  const sorted = useMemo(() => {
    const copy = [...enriched];
    copy.sort((a, b) => {
      const aVal = valueFor(a, sortKey);
      const bVal = valueFor(b, sortKey);
      return compare(aVal, bVal, sortDir);
    });
    return copy;
  }, [enriched, sortKey, sortDir]);

  function onHeaderClick(key: SortKey) {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir(key === "started_at" ? "desc" : "asc");
    }
  }

  return (
    <table className="efforts-table">
      <thead>
        <tr>
          {COLUMNS.map((c) => (
            <th key={c.key}>
              <button
                type="button"
                onClick={() => onHeaderClick(c.key)}
                aria-sort={
                  sortKey === c.key
                    ? sortDir === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                }
              >
                {c.label}
                {sortKey === c.key && (
                  <span aria-hidden> {sortDir === "asc" ? "▲" : "▼"}</span>
                )}
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sorted.map((e) => {
          const rel = windRelative(
            e.weather.wind_speed_mps,
            e.weather.wind_dir_deg,
            segment.bearing_deg,
          );
          const delta = e.adjusted_time_s - e.time_s;
          return (
            <tr key={e.id}>
              <td>{formatDate(e.started_at)}</td>
              <td>{formatTime(e.time_s)}</td>
              <td>{formatTime(e.adjusted_time_s)}</td>
              <td className={delta < 0 ? "delta-neg" : "delta-pos"}>
                {formatDelta(e.time_s, e.adjusted_time_s)}
              </td>
              <td title={rel.label}>
                {e.weather.wind_speed_mps.toFixed(1)} m/s {rel.arrow}
              </td>
              <td>{e.weather.temp_c.toFixed(1)}°C</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function valueFor(e: EnrichedEffort, key: SortKey): number | string {
  switch (key) {
    case "started_at":
      return e.started_at;
    case "time_s":
      return e.time_s;
    case "adjusted_time_s":
      return e.adjusted_time_s;
    case "delta":
      return e.adjusted_time_s - e.time_s;
    case "wind_speed_mps":
      return e.weather.wind_speed_mps;
    case "temp_c":
      return e.weather.temp_c;
  }
}
