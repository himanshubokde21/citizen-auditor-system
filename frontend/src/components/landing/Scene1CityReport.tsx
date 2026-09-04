import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ShieldCheck,
  MapPin,
  Camera,
  CheckCircle2,
  AlertTriangle,
  ArrowDown,
  Sparkles,
  FileCheck,
  Send,
  Layers,
} from "lucide-react";

import cityTopView from "@/assets/city_top_view.jpg";
import cityPotholeView from "@/assets/city_pothole_view.jpg";

export function Scene1CityReport() {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Animation Transforms mapped to scroll progress (0 to 1)
  // 1. Zoom from City Overview to Pothole Detail (0 -> 0.4)
  const overviewOpacity = useTransform(scrollYProgress, [0, 0.25, 0.4], [1, 0.8, 0]);
  const potholeViewOpacity = useTransform(scrollYProgress, [0.2, 0.4], [0, 1]);
  const mapScale = useTransform(scrollYProgress, [0, 0.4], [1, 1.45]);
  const mapY = useTransform(scrollYProgress, [0, 0.4], ["0%", "8%"]);

  // 2. Mobile Phone Floating Entrance (0.35 -> 0.55)
  const phoneY = useTransform(scrollYProgress, [0.35, 0.55], ["100%", "0%"]);
  const phoneOpacity = useTransform(scrollYProgress, [0.35, 0.5], [0, 1]);
  const phoneScale = useTransform(scrollYProgress, [0.4, 0.55], [0.8, 1]);

  // 3. Mobile UI Workflow Progression
  const categorySelected = useTransform(scrollYProgress, [0.55, 0.62], [0, 1]);
  const photoAttached = useTransform(scrollYProgress, [0.65, 0.74], [0, 1]);
  const locationTagged = useTransform(scrollYProgress, [0.74, 0.82], [0, 1]);
  const isSubmitted = useTransform(scrollYProgress, [0.84, 0.92], [0, 1]);

  // Hash Token Launch (0.88 -> 1)
  const tokenY = useTransform(scrollYProgress, [0.88, 1], ["0%", "-140%"]);
  const tokenScale = useTransform(scrollYProgress, [0.88, 1], [0.5, 1.5]);
  const tokenOpacity = useTransform(scrollYProgress, [0.88, 0.95, 1], [0, 1, 0]);

  return (
    <div ref={containerRef} className="relative h-[330vh] w-full bg-[#060a14] text-slate-100">
      {/* Sticky Fullscreen Scene Viewport */}
      <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col items-center justify-center">
        
        {/* Background Ambient Glow */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#080e1c] via-[#0f172a] to-[#02050e] pointer-events-none" />

        {/* ---------------------------------------------------- */}
        {/* 3D MINIATURE CITY MAP STAGE WITH SCROLL ZOOM */}
        {/* ---------------------------------------------------- */}
        <motion.div 
          style={{ scale: mapScale, y: mapY }} 
          className="relative w-full max-w-5xl h-[560px] max-h-[82vh] rounded-3xl overflow-hidden border-2 border-indigo-900/60 shadow-[0_25px_80px_rgba(0,0,0,0.9)] flex items-center justify-center bg-slate-950"
        >
          {/* Layer 1: Overview City Map */}
          <motion.img
            src={cityTopView}
            alt="3D Top-Down City Overview"
            style={{ opacity: overviewOpacity }}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />

          {/* Layer 2: Close-up Pothole Intersection Map */}
          <motion.img
            src={cityPotholeView}
            alt="3D City Pothole Intersection"
            style={{ opacity: potholeViewOpacity }}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />

          {/* Pothole Hazard Animated Pin Callout (Centered) */}
          <motion.div
            style={{ opacity: potholeViewOpacity }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center pointer-events-none"
          >
            <div className="flex items-center gap-2 bg-rose-600/90 text-white font-mono text-xs font-bold px-4 py-1.5 rounded-full shadow-[0_0_25px_#e11d48] border border-rose-300 backdrop-blur-md animate-bounce">
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              <span>ROAD HAZARD SPOTTED: WARD 12</span>
            </div>
          </motion.div>
        </motion.div>

        {/* ---------------------------------------------------- */}
        {/* SCENE HEADER OVERLAY */}
        {/* ---------------------------------------------------- */}
        <div className="absolute top-6 left-6 right-6 z-20 max-w-5xl mx-auto flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-3 bg-slate-900/90 border border-indigo-500/40 px-4 py-2 rounded-2xl shadow-xl backdrop-blur-md pointer-events-auto">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold">
              1
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-400">
                SCENE 1 — THE CITIZEN REPORT
              </span>
              <h3 className="font-serif font-bold text-sm text-white">
                Scroll to Zoom City & Capture Road Hazard
              </h3>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 font-mono text-xs text-indigo-300/80 bg-indigo-950/70 px-3 py-1.5 rounded-xl border border-indigo-800/40 pointer-events-auto">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Scroll Drives Story Engine</span>
            <ArrowDown className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
          </div>
        </div>

        {/* ---------------------------------------------------- */}
        {/* FLOATING MOBILE CIVICAUDIT UI DEVICE (NO HUMANS) */}
        {/* ---------------------------------------------------- */}
        <motion.div
          style={{ y: phoneY, opacity: phoneOpacity, scale: phoneScale }}
          className="absolute z-30 right-8 sm:right-16 w-full max-w-[350px] px-4"
        >
          <div className="w-full rounded-[2.5rem] bg-slate-950/95 border-4 border-indigo-500/70 shadow-[0_25px_70px_rgba(30,27,75,0.9)] p-3 text-slate-100 relative overflow-hidden backdrop-blur-2xl">
            
            {/* Phone Notch */}
            <div className="w-28 h-4 bg-slate-900 rounded-b-xl mx-auto mb-3 border-x border-b border-indigo-950 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-slate-950 border border-indigo-900/60" />
            </div>

            {/* Mobile App Screen */}
            <div className="rounded-[1.8rem] bg-slate-900 border border-slate-800 p-4 space-y-3 relative min-h-[460px] flex flex-col justify-between">
              
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-teal-500 text-slate-950 flex items-center justify-center font-bold text-xs">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="font-serif font-bold text-xs text-white">CivicAudit Mobile</span>
                </div>
                <span className="text-[9px] font-mono font-bold bg-teal-500/20 text-teal-300 border border-teal-500/40 px-2 py-0.5 rounded-full">
                  LIVE REPORTING
                </span>
              </div>

              <div className="flex-1 space-y-3">
                <div>
                  <h4 className="font-serif text-sm font-bold text-slate-100">Create Civic Report</h4>
                  <p className="text-[10px] text-slate-400">Report infrastructure damage across Nagpur Wards</p>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                  <span className="text-[9px] font-mono font-bold text-indigo-400">REPORT TYPE</span>
                  <div className="flex items-center justify-between font-serif text-xs font-bold text-white">
                    <span className="flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      Pothole / Road Damage
                    </span>
                    <motion.span style={{ opacity: categorySelected }}>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </motion.span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono font-bold text-indigo-400 flex items-center gap-1">
                      <Camera className="w-3 h-3" /> PHOTO EVIDENCE
                    </span>
                    <motion.span style={{ opacity: photoAttached }} className="text-[9px] font-mono font-bold text-emerald-400">
                      ATTACHED
                    </motion.span>
                  </div>

                  <div className="relative h-20 rounded-lg bg-slate-950 border border-slate-700 overflow-hidden flex items-center justify-center">
                    <motion.div
                      style={{ opacity: photoAttached }}
                      className="absolute inset-0 bg-gradient-to-br from-amber-950/80 to-slate-900 flex items-center justify-center p-2 text-center"
                    >
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-8 h-4 rounded-full border border-amber-400/80 bg-amber-500/20" />
                        <span className="text-[9px] font-mono text-amber-300 font-bold">pothole_evidence_w12.jpg</span>
                      </div>
                    </motion.div>

                    <motion.div style={{ opacity: useTransform(photoAttached, (v) => 1 - v) }} className="text-[10px] text-slate-500 flex items-center gap-1">
                      <span>Capturing image...</span>
                    </motion.div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs">
                    <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                    <div>
                      <span className="block text-[9px] font-mono font-bold text-indigo-400">LOCATION GEOTAG</span>
                      <span className="font-bold text-white text-[11px]">Ward 12 — Sitabuldi, Nagpur</span>
                    </div>
                  </div>
                  <motion.span style={{ opacity: locationTagged }}>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </motion.span>
                </div>
              </div>

              <div className="pt-2">
                <motion.div style={{ opacity: useTransform(isSubmitted, (v) => 1 - v) }}>
                  <button
                    type="button"
                    className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-lg flex items-center justify-center gap-2 border border-indigo-400/40"
                  >
                    <span>Submitting Report...</span>
                    <Send className="w-3.5 h-3.5 animate-pulse" />
                  </button>
                </motion.div>

                <motion.div
                  style={{ opacity: isSubmitted }}
                  className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-500/60 text-emerald-300 text-center space-y-1 shadow-lg"
                >
                  <div className="flex items-center justify-center gap-1.5 font-bold text-xs text-emerald-200">
                    <FileCheck className="w-4 h-4 text-emerald-400" />
                    <span>Report Submitted Successfully!</span>
                  </div>
                  <p className="text-[9px] font-mono text-emerald-400/80">
                    Entering CivicAudit System Verification Pipeline...
                  </p>
                </motion.div>
              </div>

            </div>
          </div>

          <motion.div
            style={{ y: tokenY, scale: tokenScale, opacity: tokenOpacity }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 bg-indigo-600 text-white font-mono text-xs font-bold px-4 py-2 rounded-2xl border-2 border-cyan-300 shadow-[0_0_30px_#06b6d4] flex items-center gap-2 pointer-events-none"
          >
            <Layers className="w-4 h-4 text-cyan-300 animate-spin" />
            <span>SHA-256 BLOCK #CIV-85285 LAUNCHED</span>
          </motion.div>
        </motion.div>

        {/* BOTTOM INDICATOR TOOLBAR */}
        <div className="absolute bottom-4 z-20 text-center text-xs font-mono text-slate-400 bg-slate-950/90 px-4 py-1.5 rounded-full border border-slate-800 shadow-xl pointer-events-none">
          <span>Scroll to zoom city & observe report entering verification pipeline</span>
        </div>

      </div>
    </div>
  );
}
