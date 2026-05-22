export function formatTime(seconds: number): string {
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDelta(rawS: number, adjustedS: number): string {
  const delta = adjustedS - rawS;
  const sign = delta >= 0 ? "+" : "−";
  const abs = Math.abs(delta);
  const mins = Math.floor(abs / 60);
  const secs = Math.round(abs % 60);
  if (mins > 0) return `${sign}${mins}:${secs.toString().padStart(2, "0")}`;
  return `${sign}${secs}s`;
}

// Returns an arrow + label for a wind vector relative to segment bearing.
// Wind direction is meteorological: the direction wind is coming FROM.
// If wind FROM ~= bearing → headwind (arrow points back along travel = ↓).
// If wind FROM is opposite ~= bearing+180 → tailwind (↑).
export function windRelative(
  windSpeedMps: number,
  windDirDeg: number,
  bearingDeg: number,
): { arrow: string; label: string } {
  if (windSpeedMps < 0.3) return { arrow: "·", label: "calm" };
  let diff = ((windDirDeg - bearingDeg) % 360 + 360) % 360;
  if (diff > 180) diff -= 360;
  const abs = Math.abs(diff);
  if (abs < 45) return { arrow: "↓", label: "headwind" };
  if (abs > 135) return { arrow: "↑", label: "tailwind" };
  return { arrow: diff > 0 ? "↘" : "↙", label: "crosswind" };
}
