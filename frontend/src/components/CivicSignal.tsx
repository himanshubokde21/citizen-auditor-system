import { useState, type CSSProperties } from "react";
import { Activity, Crosshair, ShieldCheck } from "lucide-react";

type CivicSignalProps = {
  compact?: boolean;
};

const landmarks = [
  { name: "Deekshabhoomi", detail: "Spiritual heritage", kind: "dome", angle: -145 },
  { name: "Futala Lake", detail: "Natural beauty", kind: "lake", angle: -88 },
  { name: "Sitabuldi Fort", detail: "Historic legacy", kind: "fort", angle: -28 },
  { name: "Maharajbagh Zoo", detail: "Wildlife & nature", kind: "trees", angle: 34 },
  { name: "Ramakrishna Math", detail: "Peace & culture", kind: "temple", angle: 94 },
  { name: "Zero Mile Stone", detail: "Heart of Nagpur", kind: "milestone", angle: 154 },
] as const;

export function CivicSignal({ compact = false }: CivicSignalProps) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div
      className={`civic-signal ${compact ? "civic-signal--compact" : ""} ${selected ? "has-selection" : ""}`}
      onMouseMove={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        setTilt({ x: y * -10, y: x * 12 });
      }}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      aria-label="Interactive Nagpur civic network"
    >
      <div
        className="civic-signal__scene"
        style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
      >
        <div className="civic-signal__halo" aria-hidden="true" />
        <div className="civic-signal__grid" aria-hidden="true" />
        <div className="civic-signal__orbit civic-signal__orbit--one" aria-hidden="true" />
        <div className="civic-signal__orbit civic-signal__orbit--two" aria-hidden="true" />
        <div className="civic-signal__core" aria-hidden="true">
          <div className="civic-signal__orange">
            <span className="civic-signal__orange-mark"><ShieldCheck /></span>
            <span className="civic-signal__orange-highlight" />
          </div>
          <div className="civic-signal__segments">
            {landmarks.map((landmark, index) => (
              <span key={landmark.name} className={`civic-signal__segment civic-signal__segment--${index + 1}`} style={{ "--segment-angle": `${landmark.angle}deg` } as CSSProperties} />
            ))}
          </div>
          <div className="civic-signal__energy-line" />
        </div>
        {landmarks.map((landmark, index) => (
          <button
            type="button"
            key={landmark.name}
            className={`civic-signal__landmark civic-signal__landmark--${index + 1} civic-signal__landmark--${landmark.kind} ${selected === landmark.name ? "is-selected" : ""}`}
            onClick={() => setSelected(selected === landmark.name ? null : landmark.name)}
            aria-label={`${landmark.name}, ${landmark.detail}`}
          >
            <span className="civic-signal__platform">
              <span className="civic-signal__model" aria-hidden="true">
                <span className="civic-signal__model-detail" />
              </span>
            </span>
            <span className="civic-signal__annotation">
              <b>{String(index + 1).padStart(2, "0")}</b>
              <strong>{landmark.name}</strong>
              <small>{landmark.detail}</small>
            </span>
          </button>
        ))}
        <div className="civic-signal__label">
          <span className="civic-signal__pulse" />
          <Activity aria-hidden="true" />
          24 WARDS / ONLINE
        </div>
        <div className="civic-signal__instruction"><Crosshair aria-hidden="true" /> Move to explore</div>
      </div>
    </div>
  );
}