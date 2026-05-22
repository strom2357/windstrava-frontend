import { describe, it, expect } from "vitest";
import { windAdjust } from "./windAdjust";
import type { Effort, RiderParams, Segment } from "./types";

const RIDER: RiderParams = {
  mass_total_kg: 83,
  cda_m2: 0.32,
  crr: 0.005,
  eta_drivetrain: 0.97,
};

function segment(overrides: Partial<Segment> = {}): Segment {
  return {
    id: "test",
    name: "Test",
    distance_m: 5634,
    avg_grade: 0.075,
    bearing_deg: 220,
    ...overrides,
  };
}

function effort(
  weather: Partial<Effort["weather"]>,
  time_s = 1620,
): Effort {
  return {
    id: "e",
    started_at: "2025-08-12T15:42:00Z",
    time_s,
    weather: {
      wind_speed_mps: 0,
      wind_dir_deg: 0,
      temp_c: 20,
      pressure_hpa: 1013,
      ...weather,
    },
  };
}

describe("windAdjust", () => {
  it("returns ~raw time when wind is zero", () => {
    const t = windAdjust(effort({ wind_speed_mps: 0 }), segment(), RIDER);
    expect(t).toBeGreaterThan(1619);
    expect(t).toBeLessThan(1621);
  });

  it("pure headwind makes adjusted time faster than raw (rider would be faster without wind)", () => {
    // wind blowing FROM 220 (same as bearing) = pure headwind
    const t = windAdjust(
      effort({ wind_speed_mps: 6, wind_dir_deg: 220 }),
      segment(),
      RIDER,
    );
    expect(t).toBeLessThan(1620);
  });

  it("pure tailwind makes adjusted time slower than raw (rider was helped by wind)", () => {
    // wind FROM 40 with bearing 220 = pure tailwind
    const t = windAdjust(
      effort({ wind_speed_mps: 6, wind_dir_deg: 40 }),
      segment(),
      RIDER,
    );
    expect(t).toBeGreaterThan(1620);
  });

  it("crosswind has small impact compared to headwind of same speed", () => {
    const head = windAdjust(
      effort({ wind_speed_mps: 6, wind_dir_deg: 220 }),
      segment(),
      RIDER,
    );
    const cross = windAdjust(
      effort({ wind_speed_mps: 6, wind_dir_deg: 130 }),
      segment(),
      RIDER,
    );
    const headDelta = Math.abs(1620 - head);
    const crossDelta = Math.abs(1620 - cross);
    expect(crossDelta).toBeLessThan(headDelta / 5);
  });

  it("flat segment, headwind: still faster adjusted", () => {
    const t = windAdjust(
      effort({ wind_speed_mps: 6, wind_dir_deg: 220 }, 600),
      segment({ avg_grade: 0, distance_m: 5000 }),
      RIDER,
    );
    expect(t).toBeLessThan(600);
  });

  it("steep climb (10% grade) with headwind still reduces adjusted time", () => {
    const t = windAdjust(
      effort({ wind_speed_mps: 4, wind_dir_deg: 220 }, 2200),
      segment({ avg_grade: 0.1, distance_m: 4000 }),
      RIDER,
    );
    expect(t).toBeLessThan(2200);
  });

  it("higher CdA produces a larger adjustment magnitude", () => {
    const e = effort({ wind_speed_mps: 8, wind_dir_deg: 220 });
    const s = segment();
    const aero = windAdjust(e, s, { ...RIDER, cda_m2: 0.25 });
    const draggy = windAdjust(e, s, { ...RIDER, cda_m2: 0.45 });
    const aeroDelta = Math.abs(1620 - aero);
    const draggyDelta = Math.abs(1620 - draggy);
    expect(draggyDelta).toBeGreaterThan(aeroDelta);
  });

  it("returns finite positive number for all realistic inputs", () => {
    const t = windAdjust(
      effort({ wind_speed_mps: 12, wind_dir_deg: 220 }),
      segment(),
      RIDER,
    );
    expect(Number.isFinite(t)).toBe(true);
    expect(t).toBeGreaterThan(0);
  });
});
