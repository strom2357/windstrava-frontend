import type { RiderParams } from "../lib/types";

type Props = {
  value: RiderParams;
  onChange: (next: RiderParams) => void;
};

type SliderConfig = {
  key: keyof RiderParams;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (n: number) => string;
};

const SLIDERS: SliderConfig[] = [
  {
    key: "mass_total_kg",
    label: "Total mass (rider + bike)",
    min: 50,
    max: 130,
    step: 0.5,
    format: (n) => `${n.toFixed(1)} kg`,
  },
  {
    key: "cda_m2",
    label: "CdA (drag area)",
    min: 0.2,
    max: 0.5,
    step: 0.005,
    format: (n) => `${n.toFixed(3)} m²`,
  },
  {
    key: "crr",
    label: "Crr (rolling resistance)",
    min: 0.002,
    max: 0.012,
    step: 0.0005,
    format: (n) => n.toFixed(4),
  },
  {
    key: "eta_drivetrain",
    label: "Drivetrain efficiency",
    min: 0.9,
    max: 0.99,
    step: 0.005,
    format: (n) => `${(n * 100).toFixed(1)}%`,
  },
];

export function RiderParamsForm({ value, onChange }: Props) {
  return (
    <div className="rider-params">
      <h2>Rider parameters</h2>
      {SLIDERS.map((s) => (
        <label key={s.key} className="slider-row">
          <span className="slider-label">{s.label}</span>
          <input
            type="range"
            min={s.min}
            max={s.max}
            step={s.step}
            value={value[s.key]}
            onChange={(e) =>
              onChange({ ...value, [s.key]: Number(e.target.value) })
            }
          />
          <span className="slider-value">{s.format(value[s.key])}</span>
        </label>
      ))}
    </div>
  );
}
