import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EffortsTable } from "./EffortsTable";
import type { Effort, RiderParams, Segment } from "../lib/types";

const SEGMENT: Segment = {
  id: "s",
  name: "Test",
  distance_m: 5000,
  avg_grade: 0.05,
  bearing_deg: 220,
};

const RIDER: RiderParams = {
  mass_total_kg: 83,
  cda_m2: 0.32,
  crr: 0.005,
  eta_drivetrain: 0.97,
};

const EFFORTS: Effort[] = [
  {
    id: "fast",
    started_at: "2025-01-01T12:00:00Z",
    time_s: 1500,
    weather: { wind_speed_mps: 0, wind_dir_deg: 0, temp_c: 20, pressure_hpa: 1013 },
  },
  {
    id: "slow",
    started_at: "2025-02-01T12:00:00Z",
    time_s: 1800,
    weather: { wind_speed_mps: 0, wind_dir_deg: 0, temp_c: 20, pressure_hpa: 1013 },
  },
];

function rowOrder(): string[] {
  return screen
    .getAllByRole("row")
    .slice(1) // skip header row
    .map((r) => within(r).getAllByRole("cell")[0].textContent ?? "");
}

describe("EffortsTable", () => {
  it("renders one row per effort with raw and adjusted times", () => {
    render(<EffortsTable segment={SEGMENT} efforts={EFFORTS} rider={RIDER} />);
    expect(screen.getAllByRole("row")).toHaveLength(EFFORTS.length + 1);
    // 1500s = 25:00, 1800s = 30:00 — appear in both raw + adjusted columns
    expect(screen.getAllByText("25:00").length).toBeGreaterThan(0);
    expect(screen.getAllByText("30:00").length).toBeGreaterThan(0);
  });

  it("sorts ascending by Raw Time when clicked", async () => {
    const user = userEvent.setup();
    render(<EffortsTable segment={SEGMENT} efforts={EFFORTS} rider={RIDER} />);
    await user.click(screen.getByRole("button", { name: /raw time/i }));
    const first = screen.getAllByRole("row")[1];
    // raw time is the 2nd cell
    expect(within(first).getAllByRole("cell")[1]).toHaveTextContent("25:00");
  });

  it("toggles direction on repeated header click", async () => {
    const user = userEvent.setup();
    render(<EffortsTable segment={SEGMENT} efforts={EFFORTS} rider={RIDER} />);
    const header = screen.getByRole("button", { name: /raw time/i });
    await user.click(header);
    const asc = rowOrder();
    await user.click(header);
    const desc = rowOrder();
    expect(asc).not.toEqual(desc);
    expect(asc[0]).toEqual(desc[desc.length - 1]);
  });
});
