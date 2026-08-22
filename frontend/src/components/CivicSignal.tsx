import { useState } from "react";
import { Activity, MapPin, ShieldCheck } from "lucide-react";

type CivicSignalProps = {
  compact?: boolean;
};

export function CivicSignal({ compact = false }: CivicSignalProps) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  return (
    <div
      className={`civic-signal ${compact ? "civic-signal--compact" : ""}`}
      onMouseMove={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        setTilt({ x: y * -10, y: x * 12 });
      }}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      aria-label="Interactive civic verification signal for Nagpur"
    >
      <div
        className="civic-signal__scene"
        style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
      >
        <div className="civic-signal__halo" />
        <div className="civic-signal__grid" />
        <div className="civic-signal__orb">
          <div className="civic-signal__orb-core">
            <ShieldCheck aria-hidden="true" />
          </div>
          <div className="civic-signal__orbit civic-signal__orbit--one">
            <span><MapPin aria-hidden="true" /></span>
          </div>
          <div className="civic-signal__orbit civic-signal__orbit--two">
            <span><Activity aria-hidden="true" /></span>
          </div>
        </div>
        <div className="civic-signal__label">
          <span className="civic-signal__pulse" />
          NGP / VERIFIED
        </div>
      </div>
    </div>
  );
}