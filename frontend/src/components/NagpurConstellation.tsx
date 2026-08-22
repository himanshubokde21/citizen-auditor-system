import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";

const LANDMARKS = [
  { name: "Deekshabhoomi", detail: "Spiritual heritage", kind: "dome", position: [-2.45, 0.8, 0] },
  { name: "Futala Lake", detail: "Natural beauty", kind: "lake", position: [2.45, 0.85, -0.2] },
  { name: "Sitabuldi Fort", detail: "Historic legacy", kind: "fort", position: [2.7, -1.35, -0.4] },
  { name: "Maharajbagh Zoo", detail: "Wildlife & nature", kind: "trees", position: [0.75, -2.1, 0.1] },
  { name: "Ramakrishna Math", detail: "Peace & culture", kind: "temple", position: [-1.3, -1.95, 0.2] },
  { name: "Zero Mile Stone", detail: "Heart of Nagpur", kind: "stone", position: [-2.8, -1.05, -0.1] },
] as const;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

function Orange({ revealed, split, onHover }: { revealed: boolean; split: boolean; onHover: (active: boolean) => void }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.rotation.y = clock.getElapsedTime() * 0.12;
    group.current.position.y = Math.sin(clock.getElapsedTime() * 1.1) * 0.06;
  });

  if (!revealed) return null;
  if (split) {
    return (
      <group ref={group} onPointerOver={() => onHover(true)} onPointerOut={() => onHover(false)}>
        <mesh position={[0, 0.34, 0]} rotation={[0, 0, 0.02]}>
          <sphereGeometry args={[1.12, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#ec6a18" roughness={0.48} metalness={0.08} />
        </mesh>
        <mesh position={[0, -0.34, 0]} rotation={[Math.PI, 0, -0.02]}>
          <sphereGeometry args={[1.12, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#d95112" roughness={0.48} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <torusGeometry args={[0.42, 0.025, 8, 32]} />
          <meshBasicMaterial color="#ffb347" transparent opacity={0.8} />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={group} onPointerOver={() => onHover(true)} onPointerOut={() => onHover(false)}>
      <mesh>
        <sphereGeometry args={[1.16, 32, 24]} />
        <meshStandardMaterial color="#e85e16" roughness={0.42} metalness={0.06} />
      </mesh>
      <mesh position={[0, 1.13, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.2, 8]} />
        <meshStandardMaterial color="#4b2a18" roughness={0.9} />
      </mesh>
      <mesh position={[0.12, 1.18, 0]} rotation={[0, 0, -0.45]}>
        <sphereGeometry args={[0.18, 12, 6]} />
        <meshStandardMaterial color="#365b34" roughness={0.9} />
      </mesh>
    </group>
  );
}

function OrangeSegment({ index, visible, position, active, onHover }: {
  index: number;
  visible: boolean;
  position: readonly [number, number, number];
  active: boolean;
  onHover: (active: boolean) => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current || !visible) return;
    ref.current.rotation.y = clock.getElapsedTime() * (0.16 + index * 0.015) + index;
    ref.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * 1.4 + index) * 0.035;
  });
  if (!visible) return null;
  return (
    <mesh ref={ref} position={position} rotation={[0.2, index, (index - 2.5) * 0.06]} scale={active ? 1.1 : 1}
      onPointerOver={() => onHover(true)} onPointerOut={() => onHover(false)}>
      <cylinderGeometry args={[0.46, 0.32, 0.26, 10, 1, false, index * (Math.PI / 3), Math.PI / 2.8]} />
      <meshStandardMaterial color={active ? "#ffad3d" : "#e96518"} roughness={0.36} metalness={0.08} />
    </mesh>
  );
}

function LandmarkModel({ kind }: { kind: string }) {
  if (kind === "dome" || kind === "temple") {
    return <group><mesh position={[0, 0.28, 0]}><cylinderGeometry args={[0.5, 0.62, 0.16, 16]} /><meshStandardMaterial color="#d48a4f" roughness={0.7} /></mesh><mesh position={[0, 0.58, 0]}><sphereGeometry args={[0.37, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#f0bd77" roughness={0.6} /></mesh><mesh position={[0, 0.88, 0]}><coneGeometry args={[0.08, 0.3, 8]} /><meshStandardMaterial color="#f1d09a" /></mesh></group>;
  }
  if (kind === "lake") {
    return <group><mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.7, 32]} /><meshStandardMaterial color="#3b8191" roughness={0.22} metalness={0.2} /></mesh><mesh position={[0.18, 0.34, 0.05]}><boxGeometry args={[0.5, 0.08, 0.12]} /><meshStandardMaterial color="#ead5a6" /></mesh></group>;
  }
  if (kind === "fort") {
    return <group><mesh position={[0, 0.34, 0]}><boxGeometry args={[0.8, 0.45, 0.6]} /><meshStandardMaterial color="#9b6948" roughness={0.85} /></mesh><mesh position={[-0.28, 0.68, 0]}><coneGeometry args={[0.16, 0.35, 4]} /><meshStandardMaterial color="#744835" /></mesh><mesh position={[0.28, 0.68, 0]}><coneGeometry args={[0.16, 0.35, 4]} /><meshStandardMaterial color="#744835" /></mesh></group>;
  }
  if (kind === "trees") {
    return <group>{[-0.3, 0, 0.3].map((x) => <group key={x} position={[x, 0, x * 0.3]}><mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.035, 0.05, 0.35, 7]} /><meshStandardMaterial color="#65432a" /></mesh><mesh position={[0, 0.62, 0]}><dodecahedronGeometry args={[0.25, 0]} /><meshStandardMaterial color="#4c7d4a" roughness={0.9} /></mesh></group>)}</group>;
  }
  return <group><mesh position={[0, 0.38, 0]}><cylinderGeometry args={[0.24, 0.32, 0.65, 8]} /><meshStandardMaterial color="#c89457" roughness={0.7} /></mesh><mesh position={[0, 0.78, 0]}><torusGeometry args={[0.24, 0.035, 8, 20]} /><meshBasicMaterial color="#ff993b" /></mesh></group>;
}

function Landmark({ landmark, index, visible, active, onClick, onHover }: {
  landmark: typeof LANDMARKS[number];
  index: number;
  visible: boolean;
  active: boolean;
  onClick: () => void;
  onHover: (active: boolean) => void;
}) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!group.current || !visible) return;
    group.current.position.y = landmark.position[1] + Math.sin(clock.getElapsedTime() * 0.8 + index) * 0.035;
    group.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.35 + index) * 0.06;
  });
  if (!visible) return null;
  return (
    <group ref={group} position={landmark.position} scale={active ? 1.12 : 1}
      onPointerOver={() => onHover(true)} onPointerOut={() => onHover(false)} onClick={onClick}>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.72, 0.72, 0.08, 32]} /><meshStandardMaterial color={active ? "#f37b24" : "#70351d"} emissive="#57230e" emissiveIntensity={active ? 0.5 : 0.15} /></mesh>
      <LandmarkModel kind={landmark.kind} />
      <Html center distanceFactor={7} position={[0, -0.62, 0]} style={{ pointerEvents: "none" }}>
        <div className={`constellation-label ${active ? "is-active" : ""}`}><span className="constellation-label__line" /><strong>0{index + 1}</strong><span>{landmark.name}</span><small>{landmark.detail}</small></div>
      </Html>
    </group>
  );
}

function Scene({ reduced }: { reduced: boolean }) {
  const elapsed = useRef(0);
  const scene = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const positions = useMemo(() => LANDMARKS.map((landmark) => landmark.position), []);

  useFrame((state, delta) => {
    elapsed.current += delta;
    if (!scene.current) return;
    scene.current.rotation.x = THREE.MathUtils.lerp(scene.current.rotation.x, -state.pointer.y * 0.06, 0.05);
    scene.current.rotation.y = THREE.MathUtils.lerp(scene.current.rotation.y, state.pointer.x * 0.1, 0.05);
  });

  const time = reduced ? 9 : elapsed.current;
  const orangeVisible = time > 0.35;
  const split = time > 2.55;
  const segmentsVisible = time > 3.35;
  const revealedCount = reduced ? 6 : Math.min(6, Math.max(0, Math.floor((time - 4) / 0.62) + 1));

  return (
    <group ref={scene}>
      <pointLight position={[0, 1, 2]} intensity={3.5} color="#ff8b38" distance={7} />
      <ambientLight intensity={0.35} color="#9fb2c8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.45, 0]}><circleGeometry args={[3.9, 64]} /><meshBasicMaterial color="#131a23" transparent opacity={0.55} /></mesh>
      <Orange revealed={orangeVisible} split={split} onHover={(active) => setHovered(active ? -1 : null)} />
      {positions.map((position, index) => <OrangeSegment key={`segment-${index}`} index={index} visible={segmentsVisible} position={[position[0] * 0.43, position[1] * 0.43, 0.45]} active={hovered === index} onHover={(active) => setHovered(active ? index : null)} />)}
      {LANDMARKS.map((landmark, index) => <Landmark key={landmark.name} landmark={landmark} index={index} visible={segmentsVisible && index < revealedCount} active={hovered === index || selected === index} onClick={() => setSelected(selected === index ? null : index)} onHover={(active) => setHovered(active ? index : null)} />)}
    </group>
  );
}

export function NagpurConstellation() {
  const reduced = useReducedMotion();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      setWebgl(Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl")));
    } catch {
      setWebgl(false);
    }
  }, []);

  return (
    <div className="nagpur-constellation" aria-label="Interactive Nagpur landmark constellation">
      {webgl && !reduced ? (
        <Canvas camera={{ position: [0, 0, 8.5], fov: 36 }} dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }}>
          <Scene reduced={reduced} />
        </Canvas>
      ) : (
        <div className="nagpur-constellation__fallback" aria-label="Six Nagpur civic landmarks">
          <div className="fallback-orange"><span>✓</span></div>
          {LANDMARKS.map((landmark, index) => (
            <div key={landmark.name} className={`fallback-landmark fallback-landmark--${index + 1}`}>
              <span className="fallback-landmark__platform" />
              <span className="fallback-landmark__mark">{String(index + 1).padStart(2, "0")}</span>
              <strong>{landmark.name}</strong>
            </div>
          ))}
        </div>
      )}
      <div className="nagpur-constellation__caption"><span className="constellation-pulse" /> 6 places / 1 city</div>
    </div>
  );
}