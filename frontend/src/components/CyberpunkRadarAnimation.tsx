import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  Activity,
  CheckCircle,
  Cpu,
  Briefcase,
  ShieldAlert,
  Database,
  Lock,
  Zap,
} from "lucide-react";

interface AuditMatrixNode {
  id: string;
  name: string;
  category: string;
  stat: string;
  badge: string;
  icon: React.ElementType;
  color: string;
  glowColor: string;
  count: string;
  details: string;
}

const MATRIX_NODES: AuditMatrixNode[] = [
  {
    id: "reports",
    name: "Civic Reports Stream",
    category: "Citizen Submissions & Audit",
    stat: "99.4% Verified",
    badge: "Live Audit",
    icon: ShieldCheck,
    color: "#AEB3E0", // Dusk indigo
    glowColor: "rgba(106, 111, 196, 0.4)",
    count: "280 Reports",
    details: "SHA-256 block hash generated on report submission across 30 Nagpur Wards.",
  },
  {
    id: "ai_budget",
    name: "AI Neural Budget Engine",
    category: "Cost Estimation & Inflation",
    stat: "±2.1% Accuracy",
    badge: "AI Guard",
    icon: Cpu,
    color: "#f59e0b", // Amber
    glowColor: "rgba(245, 158, 11, 0.4)",
    count: "₹14.8M Analyzed",
    details: "Automated machine learning material & labor estimation models.",
  },
  {
    id: "bidding",
    name: "Contract Bidding Vault",
    category: "Open Marketplace Bids",
    stat: "Zero-Knowledge",
    badge: "Marketplace",
    icon: Briefcase,
    color: "#10b981", // Emerald
    glowColor: "rgba(16, 185, 129, 0.4)",
    count: "24 Contractors",
    details: "Sealed competitive contractor bids preventing price collusion.",
  },
  {
    id: "sentinel",
    name: "Anti-Corruption Sentinel",
    category: "Whistleblower & Risk Flags",
    stat: "Zero Misuse",
    badge: "Shielded",
    icon: ShieldAlert,
    color: "#6A6FC4", // Indigo
    glowColor: "rgba(106, 111, 196, 0.4)",
    count: "100% Flag Tracked",
    details: "Detects single-bid anomalies, direct assignments, and cost inflation.",
  },
  {
    id: "ledger",
    name: "Immutable SHA-256 Ledger",
    category: "Blockchain Consensus",
    stat: "#85,285 Sealed",
    badge: "Immutable",
    icon: Database,
    color: "#33377A", // Deep indigo
    glowColor: "rgba(51, 55, 122, 0.4)",
    count: "256-Bit Cryptographic",
    details: "Publicly readable immutable audit chain accessible by all citizens.",
  },
];

const INITIAL_HASHES = [
  { block: "#85285", hash: "0xdfa1...530d", event: "AI Budget Engine: Neural Cost Model Sealed", status: "VALID" },
  { block: "#85284", hash: "0x4474...d8d3", event: "Civic Reports Stream: Ward 12 Verified", status: "VALID" },
  { block: "#85283", hash: "0xd807...9b30", event: "Contract Bidding Vault: Sealed Bid Logged", status: "VALID" },
  { block: "#85282", hash: "0x3e61...2a24", event: "SHA-256 Ledger: Block Height #85,282 Sealed", status: "VALID" },
];

export function CyberpunkRadarAnimation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeNode, setActiveNode] = useState<AuditMatrixNode>(MATRIX_NODES[0]);
  const [nodeScreenPos, setNodeScreenPos] = useState<Record<string, { x: number; y: number; scale: number; opacity: number }>>({});
  const [hashes, setHashes] = useState(INITIAL_HASHES);
  const [hashSpeed, setHashSpeed] = useState(2480);

  // Live simulation of block stream
  useEffect(() => {
    const interval = setInterval(() => {
      const randomNode = MATRIX_NODES[Math.floor(Math.random() * MATRIX_NODES.length)];
      const blockNum = Math.floor(85286 + Math.random() * 500);
      const randomHash = "0x" + Math.random().toString(16).substring(2, 6) + "..." + Math.random().toString(16).substring(2, 6);
      const actions = ["Block Chain Sealed", "Trust Score Updated", "Neural Audit Completed", "Consensus Verified"];
      const act = actions[Math.floor(Math.random() * actions.length)];

      setHashes((prev) => [
        { block: `#${blockNum}`, hash: randomHash, event: `${randomNode.name}: ${act}`, status: "VALID" },
        ...prev.slice(0, 3),
      ]);
      setHashSpeed(Math.floor(2450 + Math.random() * 60));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  // 3D Holographic Matrix Canvas Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let rotationAngle = 0;

    // Background Particle Starfield
    const particles = Array.from({ length: 50 }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: Math.random() * 0.8 + 0.2,
      size: Math.random() * 1.8 + 0.5,
      speed: Math.random() * 0.0004 + 0.0002,
    }));

    const render = () => {
      const width = (canvas.width = canvas.parentElement?.clientWidth || 650);
      const height = (canvas.height = canvas.parentElement?.clientHeight || 470);
      const centerX = width * 0.48;
      const centerY = height * 0.52;

      ctx.clearRect(0, 0, width, height);

      // 1. Draw Starfield & Particle Constellation
      particles.forEach((p) => {
        p.y -= p.speed;
        if (p.y < 0) p.y = 1;

        const px = p.x * width;
        const py = p.y * height;

        ctx.fillStyle = `rgba(106, 111, 196, ${0.2 * p.z})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size * p.z, 0, Math.PI * 2);
        ctx.fill();
      });

      // 2. Draw Central 3D Holographic Cryptographic Core (Rotating Orb)
      rotationAngle += 0.012;
      const coreRadius = 42;

      ctx.save();
      ctx.translate(centerX, centerY);

      // Outer Glowing Ring 1
      ctx.strokeStyle = "rgba(106, 111, 196, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, coreRadius * 1.8, coreRadius * 0.9, rotationAngle, 0, Math.PI * 2);
      ctx.stroke();

      // Outer Glowing Ring 2 (Cross Axis)
      ctx.strokeStyle = "rgba(245, 158, 11, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 0, coreRadius * 1.6, coreRadius * 0.8, -rotationAngle * 1.4, 0, Math.PI * 2);
      ctx.stroke();

      // Inner Core Globe
      const coreGrad = ctx.createRadialGradient(-5, -5, 4, 0, 0, coreRadius);
      coreGrad.addColorStop(0, "#F3E9D7");
      coreGrad.addColorStop(0.4, "#AEB3E0");
      coreGrad.addColorStop(0.8, "#6A6FC4");
      coreGrad.addColorStop(1, "#33377A");

      ctx.fillStyle = coreGrad;
      ctx.shadowColor = "#6A6FC4";
      ctx.shadowBlur = 30;
      ctx.beginPath();
      ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Pulsing Core Wireframe
      ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, coreRadius, coreRadius * 0.4, rotationAngle * 2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

      // 3. Calculate Orbital Node 3D Projection Coordinates
      const orbitRx = width * 0.36;
      const orbitRy = height * 0.26;
      const newPos: Record<string, { x: number; y: number; scale: number; opacity: number }> = {};

      MATRIX_NODES.forEach((node, idx) => {
        const angle = rotationAngle * 0.6 + (idx * Math.PI * 2) / MATRIX_NODES.length;
        const nx = centerX + orbitRx * Math.cos(angle);
        const ny = centerY + orbitRy * Math.sin(angle);
        const depth = Math.sin(angle); // -1 (back) to 1 (front)
        const scale = 0.85 + (depth + 1) * 0.15; // 0.85 to 1.15
        const opacity = 0.6 + (depth + 1) * 0.2; // 0.6 to 1.0

        newPos[node.id] = { x: nx, y: ny, scale, opacity };

        // 4. Draw Energy Laser Beams linking Core to Active / Hovered Node
        if (node.id === activeNode.id) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(centerX, centerY);
          ctx.lineTo(nx, ny);
          ctx.strokeStyle = node.color;
          ctx.lineWidth = 2;
          ctx.shadowColor = node.color;
          ctx.shadowBlur = 15;
          ctx.setLineDash([6, 6]);
          ctx.stroke();

          // Traveling Energy Pulse Particle
          const pulseProgress = (Date.now() % 1200) / 1200;
          const px = centerX + (nx - centerX) * pulseProgress;
          const py = centerY + (ny - centerY) * pulseProgress;

          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      });

      setNodeScreenPos(newPos);
      animationFrameId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [activeNode.id]);

  return (
    <div className="relative w-full h-[470px] rounded-3xl bg-[#12143A] border border-indigo-500/40 overflow-hidden shadow-2xl">
      {/* Ambient Gradient Atmosphere */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-950/50 via-[#1E2150] to-[#12143A]" />

      {/* Canvas Shader Layer */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-10 pointer-events-none" />

      {/* Top Left Title Bar */}
      <div className="absolute top-4 left-5 z-20 font-mono text-xs text-cyan-400/80 tracking-wider">
        <p className="font-bold text-cyan-300 flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 animate-pulse text-amber-400" />
          SHA-256 Quantum Core — {hashSpeed} H/s
        </p>
        <p className="text-[10px] text-cyan-500/60 mt-0.5">3D Holographic Neural Audit Stream</p>
      </div>

      {/* Center Lock Aura Label */}
      <div className="absolute top-[52%] left-[48%] -translate-x-1/2 -translate-y-1/2 z-15 pointer-events-none flex flex-col items-center">
        <div className="w-10 h-10 rounded-full border border-cyan-400/60 bg-cyan-500/10 flex items-center justify-center text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.4)] animate-pulse">
          <Lock className="w-5 h-5" />
        </div>
        <span className="font-mono text-[9px] font-bold text-cyan-300 tracking-widest mt-1 uppercase bg-slate-950/80 px-2 py-0.5 rounded border border-cyan-900/60">
          SECURE CONSENSUS
        </span>
      </div>

      {/* Interactive 3D Orbital Holographic Data Nodes */}
      {MATRIX_NODES.map((node) => {
        const pos = nodeScreenPos[node.id];
        if (!pos) return null;
        const isSelected = activeNode.id === node.id;
        const Icon = node.icon;

        return (
          <div
            key={node.id}
            style={{
              left: `${pos.x}px`,
              top: `${pos.y}px`,
              opacity: pos.opacity,
              transform: `translate(-50%, -50%) scale(${pos.scale})`,
            }}
            onClick={() => setActiveNode(node)}
            className="absolute z-30 cursor-pointer group"
          >
            <motion.div
              whileHover={{ scale: 1.15 }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-2xl border text-xs font-mono backdrop-blur-xl transition-all shadow-xl ${
                isSelected
                  ? "bg-slate-950/90 border-cyan-400 text-white font-bold ring-2 ring-cyan-400/40 shadow-cyan-500/20"
                  : "bg-slate-950/80 border-slate-800 text-slate-300 group-hover:border-cyan-500/60 group-hover:text-white"
              }`}
            >
              <div
                className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${node.color}20`, color: node.color, border: `1px solid ${node.color}50` }}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold leading-tight">{node.name}</span>
                <span className="text-[9px] font-normal text-slate-400">{node.count}</span>
              </div>
            </motion.div>
          </div>
        );
      })}

      {/* Floating Selected Node Holographic Data HUD (Top Right) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeNode.id}
          initial={{ opacity: 0, y: 10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.95 }}
          className="absolute top-5 right-5 z-40 w-72 rounded-2xl border bg-slate-950/90 p-4 shadow-2xl backdrop-blur-2xl"
          style={{ borderColor: `${activeNode.color}60` }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: `${activeNode.color}20`, color: activeNode.color }}
              >
                <activeNode.icon className="w-4 h-4" />
              </div>
              <h4 className="font-serif font-bold text-sm text-slate-100">{activeNode.name}</h4>
            </div>
            <span
              className="rounded px-2 py-0.5 font-mono text-[9px] font-bold border"
              style={{ backgroundColor: `${activeNode.color}15`, color: activeNode.color, borderColor: `${activeNode.color}40` }}
            >
              {activeNode.badge}
            </span>
          </div>

          <p className="mt-2 font-mono text-xs font-semibold text-emerald-400 flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5" />
            {activeNode.stat}
          </p>

          <p className="mt-1.5 text-xs text-slate-300/80 leading-relaxed font-sans">
            {activeNode.details}
          </p>

          {/* Animated Matrix Neural Bar */}
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="h-full rounded-full"
              style={{ backgroundColor: activeNode.color }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>{activeNode.category}</span>
            <span className="font-bold text-slate-200">{activeNode.count}</span>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Live SHA-256 Audit Terminal Bar */}
      <div className="absolute bottom-0 left-0 right-0 z-20 border-t border-cyan-950/80 bg-slate-950/95 px-4 py-2 backdrop-blur-md flex items-center justify-between text-[11px] font-mono">
        <div className="flex items-center gap-2 text-cyan-400/80 truncate max-w-[80%]">
          <Activity className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span className="text-slate-400 font-bold">{hashes[0]?.block}</span>
          <span className="text-cyan-600/70">{hashes[0]?.hash}</span>
          <span className="text-slate-200 truncate">{hashes[0]?.event}</span>
        </div>

        <div className="flex items-center gap-1 text-emerald-400 font-bold text-[10px] shrink-0 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-md">
          <CheckCircle className="w-3 h-3" />
          <span>CHAIN VERIFIED</span>
        </div>
      </div>
    </div>
  );
}


