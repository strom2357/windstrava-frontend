export type Segment = {
  id: string;
  name: string;
  distance_m: number;
  avg_grade: number;
  bearing_deg: number;
};

export type Weather = {
  wind_speed_mps: number;
  wind_dir_deg: number;
  temp_c: number;
  pressure_hpa: number;
};

export type Effort = {
  id: string;
  started_at: string;
  time_s: number;
  weather: Weather;
};

export type RiderParams = {
  mass_total_kg: number;
  cda_m2: number;
  crr: number;
  eta_drivetrain: number;
};

export type EffortsPayload = {
  segment: Segment;
  efforts: Effort[];
};

export type EnrichedEffort = Effort & {
  adjusted_time_s: number;
};
