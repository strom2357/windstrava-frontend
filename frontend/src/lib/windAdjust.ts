import type { Effort, RiderParams, Segment } from "./types";

const G = 9.80665;
const R_SPECIFIC_DRY_AIR = 287.058;

function airDensity(tempC: number, pressureHpa: number): number {
  const tKelvin = tempC + 273.15;
  const pressurePa = pressureHpa * 100;
  return pressurePa / (R_SPECIFIC_DRY_AIR * tKelvin);
}

function headwindComponent(
  windSpeedMps: number,
  windDirDeg: number,
  bearingDeg: number,
): number {
  const relativeRad = ((windDirDeg - bearingDeg) * Math.PI) / 180;
  return windSpeedMps * Math.cos(relativeRad);
}

function totalPower(
  vGround: number,
  vAir: number,
  rho: number,
  cda: number,
  crr: number,
  mass: number,
  gradeRad: number,
  eta: number,
): number {
  const pDrag = 0.5 * rho * cda * vAir * Math.abs(vAir) * vGround;
  const pRoll = crr * mass * G * Math.cos(gradeRad) * vGround;
  const pGrav = mass * G * Math.sin(gradeRad) * vGround;
  return (pDrag + pRoll + pGrav) / eta;
}

// Given total power P and zero wind, solve for v such that totalPower(v, v, ...) = P.
// Newton-Raphson on f(v) = totalPower(v, v, ...) - P. Monotonic in v for v > 0, so converges fast.
function solveSpeedForPower(
  targetPower: number,
  rho: number,
  cda: number,
  crr: number,
  mass: number,
  gradeRad: number,
  eta: number,
  initialGuess: number,
): number {
  let v = Math.max(initialGuess, 0.5);
  for (let i = 0; i < 50; i++) {
    const fv = totalPower(v, v, rho, cda, crr, mass, gradeRad, eta) - targetPower;
    // Analytical derivative of (0.5 * rho * cda * v^3 + (crr*m*g*cos + m*g*sin) * v) / eta
    const dPdv =
      ((1.5 * rho * cda * v * v) +
        crr * mass * G * Math.cos(gradeRad) +
        mass * G * Math.sin(gradeRad)) /
      eta;
    if (Math.abs(dPdv) < 1e-9) break;
    const next = v - fv / dPdv;
    if (!Number.isFinite(next) || next <= 0) {
      v = v / 2;
      continue;
    }
    if (Math.abs(next - v) < 1e-6) {
      v = next;
      break;
    }
    v = next;
  }
  return v;
}

export function windAdjust(
  effort: Effort,
  segment: Segment,
  rider: RiderParams,
): number {
  const { time_s, weather } = effort;
  const { distance_m, avg_grade, bearing_deg } = segment;
  const { mass_total_kg, cda_m2, crr, eta_drivetrain } = rider;

  if (time_s <= 0 || distance_m <= 0) return time_s;

  const vGround = distance_m / time_s;
  const headwind = headwindComponent(
    weather.wind_speed_mps,
    weather.wind_dir_deg,
    bearing_deg,
  );
  const vAir = vGround + headwind;
  const rho = airDensity(weather.temp_c, weather.pressure_hpa);
  const gradeRad = Math.atan(avg_grade);

  const pActual = totalPower(
    vGround,
    vAir,
    rho,
    cda_m2,
    crr,
    mass_total_kg,
    gradeRad,
    eta_drivetrain,
  );

  // If actual power came out non-positive (steep tailwind on a descent could pencil it),
  // fall back to raw time — the model has nothing meaningful to invert.
  if (pActual <= 0) return time_s;

  const vAdjusted = solveSpeedForPower(
    pActual,
    rho,
    cda_m2,
    crr,
    mass_total_kg,
    gradeRad,
    eta_drivetrain,
    vGround,
  );

  return distance_m / vAdjusted;
}
