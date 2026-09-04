import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Loader2, AlertTriangle, Lock, Sparkles, RefreshCw } from "lucide-react";

interface Blockchain3DCubeProps {
  isValid?: boolean;
  isVerifying?: boolean;
  blockCount?: number;
  onVerify?: () => void;
}

export function Blockchain3DCube({
  isValid = true,
  isVerifying = false,
  blockCount = 12,
  onVerify,
}: Blockchain3DCubeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [rotX, setRotX] = useState(0.4);
  const [rotY, setRotY] = useState(0.6);
  const lastMousePos = useRef({ x: 0, y: 0 });

  // Handle Mouse Drag 3D Rotation
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const deltaX = e.clientX - lastMousePos.current.x;
    const deltaY = e.clientY - lastMousePos.current.y;
    setRotY((prev) => prev + deltaX * 0.01);
    setRotX((prev) => prev + deltaY * 0.01);
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => setIsDragging(false);

  // 3D Canvas Projection & Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let autoRotY = rotY;
    let autoRotX = rotX;
    let particleAngle = 0;

    // 8 Vertices of a 3D Cube
    const size = 60;
    const vertices3D = [
      { x: -size, y: -size, z: -size },
      { x: size, y: -size, z: -size },
      { x: size, y: size, z: -size },
      { x: -size, y: size, z: -size },
      { x: -size, y: -size, z: size },
      { x: size, y: -size, z: size },
      { x: size, y: size, z: size },
      { x: -size, y: size, z: size },
    ];

    // 12 Edges connecting vertices
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0], // Back face
      [4, 5], [5, 6], [6, 7], [7, 4], // Front face
      [0, 4], [1, 5], [2, 6], [3, 7], // Connecting edges
    ];

    const render = () => {
      const width = (canvas.width = canvas.parentElement?.clientWidth || 320);
      const height = (canvas.height = canvas.parentElement?.clientHeight || 320);
      const centerX = width / 2;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      // Auto rotation speed adjusts when verifying
      const speed = isVerifying ? 0.04 : 0.008;
      if (!isDragging) {
        autoRotY += speed;
        autoRotX += speed * 0.5;
      } else {
        autoRotY = rotY;
        autoRotX = rotX;
      }

      // Determine Theme Colors based on Validation State
      let primaryColor = "#10b981"; // Emerald green (Verified)
      let glowColor = "rgba(16, 185, 129, 0.4)";
      let particleColor = "#34d399";

      if (isVerifying) {
        primaryColor = "#f59e0b"; // Amber (Auditing)
        glowColor = "rgba(245, 158, 11, 0.5)";
        particleColor = "#fbbf24";
      } else if (!isValid) {
        primaryColor = "#ef4444"; // Red (Tampered)
        glowColor = "rgba(239, 68, 68, 0.5)";
        particleColor = "#f87171";
      }

      // Rotate Vertices in 3D Space
      const projected = vertices3D.map((v) => {
        // Rotate around Y axis
        let x1 = v.x * Math.cos(autoRotY) + v.z * Math.sin(autoRotY);
        let z1 = -v.x * Math.sin(autoRotY) + v.z * Math.cos(autoRotY);
        let y1 = v.y;

        // Rotate around X axis
        let y2 = y1 * Math.cos(autoRotX) - z1 * Math.sin(autoRotX);
        let z2 = y1 * Math.sin(autoRotX) + z1 * Math.cos(autoRotX);
        let x2 = x1;

        // Perspective Projection
        const fov = 250;
        const scale = fov / (fov + z2 + 150);
        return {
          x: centerX + x2 * scale,
          y: centerY + y2 * scale,
          z: z2,
          scale,
        };
      });

      // Render Ambient Glow Aura
      const auraGradient = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, 120);
      auraGradient.addColorStop(0, glowColor);
      auraGradient.addColorStop(1, "transparent");
      ctx.fillStyle = auraGradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 120, 0, Math.PI * 2);
      ctx.fill();

      // Render 3D Edges
      edges.forEach(([startIdx, endIdx]) => {
        const p1 = projected[startIdx];
        const p2 = projected[endIdx];

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = primaryColor;
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.shadowBlur = 0;
      });

      // Render 3D Vertices (Glowing Nodes)
      projected.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4 * p.scale, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = primaryColor;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Render Orbiting SHA-256 Cryptographic Ring
      particleAngle += isVerifying ? 0.06 : 0.02;
      const ringRadiusX = 110;
      const ringRadiusY = 35;
      for (let i = 0; i < 8; i++) {
        const pRad = particleAngle + (i * Math.PI) / 4;
        const px = centerX + Math.cos(pRad) * ringRadiusX;
        const py = centerY + Math.sin(pRad) * ringRadiusY;

        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fillStyle = particleColor;
        ctx.shadowColor = particleColor;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animId);
  }, [isValid, isVerifying, rotX, rotY, isDragging]);

  return (
    <div className="relative flex h-[340px] w-full flex-col items-center justify-between overflow-hidden rounded-2xl border border-white/10 bg-slate-950/90 p-5 shadow-2xl backdrop-blur-xl">
      {/* Background ambient lighting */}
      <div
        className={`pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full blur-3xl transition-colors duration-500 ${
          isVerifying
            ? "bg-amber-500/20"
            : isValid
            ? "bg-emerald-500/20"
            : "bg-red-500/20"
        }`}
      />

      {/* Header Info */}
      <div className="relative z-10 flex w-full items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-emerald-400" />
          <span className="font-serif text-sm font-bold text-white">
            SHA-256 3D Blockchain Cube
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-slate-300">
            {blockCount} Blocks Sealed
          </span>
        </div>
      </div>

      {/* Interactive 3D Canvas Stage */}
      <div
        className="relative flex h-[210px] w-full cursor-grab items-center justify-center active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        {/* Center Overlay Floating Core Icon */}
        <div className="pointer-events-none absolute z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-900/80 text-white shadow-xl backdrop-blur-md">
          {isVerifying ? (
            <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
          ) : isValid ? (
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-red-400" />
          )}
        </div>

        <div className="pointer-events-none absolute bottom-1 right-2 font-mono text-[9px] text-slate-500">
          Drag to rotate 3D
        </div>
      </div>

      {/* Footer Controls / Status Bar */}
      <div className="relative z-10 flex w-full items-center justify-between border-t border-white/10 pt-3">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              isVerifying
                ? "animate-ping bg-amber-400"
                : isValid
                ? "bg-emerald-400"
                : "bg-red-400"
            }`}
          />
          <span className="font-mono text-xs font-semibold text-white">
            {isVerifying
              ? "Verifying Hash Chain..."
              : isValid
              ? "Ledger 100% Tamper-Proof"
              : "Tampering Warning Detected"}
          </span>
        </div>

        {onVerify && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onVerify}
            disabled={isVerifying}
            className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs font-medium text-emerald-400 hover:bg-emerald-500/20 disabled:opacity-50"
          >
            {isVerifying ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>{isVerifying ? "Auditing..." : "Re-Verify"}</span>
          </motion.button>
        )}
      </div>
    </div>
  );
}
