import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  Briefcase,
  CheckCircle2,
  Building2,
  Sparkles,
  ArrowRight,
  TrendingDown,
  Wrench,
  Hammer,
  Award,
} from "lucide-react";

import cityPotholeView from "@/assets/city_pothole_view.jpg";
import cityRepairedView from "@/assets/city_repaired_view.jpg";

export function Scene3ContractorExecution() {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const dashboardY = useTransform(scrollYProgress, [0, 0.2], ["60px", "0px"]);
  const dashboardOpacity = useTransform(scrollYProgress, [0, 0.2], [0, 1]);
  const bidSubmitted = useTransform(scrollYProgress, [0.22, 0.35], [0, 1]);
  const contractorSelected = useTransform(scrollYProgress, [0.4, 0.55], [0, 1]);
  const repairProgress = useTransform(scrollYProgress, [0.6, 0.9], [0, 1]);

  return (
    <div ref={containerRef} className="relative h-[320vh] w-full bg-[#070b16] text-slate-100 border-t border-indigo-950">
      <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col items-center justify-center p-4 sm:p-6">
        
        <div className="absolute inset-0 bg-gradient-to-b from-[#080d1b] via-[#0f172a] to-[#020617] pointer-events-none" />

        {/* SCENE HEADER */}
        <div className="absolute top-6 left-6 right-6 z-20 max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3 bg-slate-900/90 border border-indigo-500/40 px-4 py-2 rounded-2xl shadow-xl backdrop-blur-md">
            <div className="w-8 h-8 rounded-xl bg-amber-600 text-slate-950 flex items-center justify-center font-bold">
              3
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400">
                SCENE 3 — CONTRACTOR BIDDING & INFRASTRUCTURE EXECUTION
              </span>
              <h3 className="font-serif font-bold text-sm text-white">
                Contractor Bids, Awarded, & Road Pothole is Repaired
              </h3>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 font-mono text-xs text-amber-300/80 bg-amber-950/60 px-3 py-1.5 rounded-xl border border-amber-800/40">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Competitive Marketplace & Repair</span>
          </div>
        </div>

        {/* CONTRACTOR DASHBOARD APPLICATION FRAME (NO HUMANS) */}
        <motion.div
          style={{ y: dashboardY, opacity: dashboardOpacity }}
          className="relative z-30 w-full max-w-5xl rounded-3xl bg-slate-950 border-2 border-amber-900/60 shadow-[0_25px_70px_rgba(15,23,42,0.9)] overflow-hidden flex flex-col h-[560px] max-h-[85vh]"
        >
          <div className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-rose-500/80" />
              <div className="w-3 h-3 rounded-full bg-amber-500/80" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
              <span className="ml-2 font-mono text-xs text-slate-400 font-bold flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-amber-400" />
                CivicAudit Contractor Portal — Sealed Bid Vault
              </span>
            </div>

            <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-[10px] px-2 py-0.5 rounded font-bold">
              VERIFIED CONTRACTOR: INFRA-BUILD LTD.
            </span>
          </div>

          <div className="flex-1 grid grid-cols-12 overflow-hidden p-4 sm:p-6 gap-4">
            
            {/* Left Stage: Bidding Vault */}
            <div className="col-span-12 md:col-span-6 flex flex-col justify-between space-y-3">
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-serif font-bold text-xs text-white">Project: Road Repair #CC-2026-12</span>
                  <span className="font-mono text-[10px] text-amber-400 font-bold">ESTIMATED: ₹45,000</span>
                </div>

                <div className="space-y-2 font-mono text-xs">
                  <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-slate-400">Competitive Bid Amount:</span>
                    <span className="font-bold text-emerald-400 flex items-center gap-1">
                      <TrendingDown className="w-3.5 h-3.5" /> ₹42,000
                    </span>
                  </div>

                  <motion.div style={{ opacity: useTransform(bidSubmitted, (v) => 1 - v) }}>
                    <button
                      type="button"
                      className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg"
                    >
                      <span>Submitting Sealed Bid...</span>
                    </button>
                  </motion.div>

                  <motion.div
                    style={{ opacity: bidSubmitted }}
                    className="p-2 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-center font-mono text-[11px] font-bold flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Bid Sealed & Vaulted ✓</span>
                  </motion.div>
                </div>
              </div>

              <motion.div
                style={{ opacity: contractorSelected }}
                className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950 to-slate-900 border-2 border-emerald-500/60 shadow-xl space-y-1.5"
              >
                <div className="flex items-center gap-2 font-serif font-bold text-xs text-emerald-300">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>CONTRACT AWARDED TO INFRA-BUILD LTD.</span>
                </div>
                <p className="text-[10px] text-slate-300 leading-tight">
                  Lowest competitive bid of ₹42,000 selected. Work Order issued across Ward 12.
                </p>
              </motion.div>
            </div>

            {/* Right Stage: 3D MINIATURE ROAD REPAIR STAGE */}
            <div className="col-span-12 md:col-span-6 p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between items-center text-center relative overflow-hidden">
              <div className="w-full flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                <span className="font-mono text-[10px] font-bold text-slate-400 flex items-center gap-1">
                  <Wrench className="w-3.5 h-3.5 text-amber-400" /> 3D ROAD REPAIR STAGE
                </span>
                <span className="font-mono text-[10px] font-bold text-emerald-400">
                  {repairProgress.get() > 0.8 ? "WORK COMPLETED" : "EXECUTION IN PROGRESS"}
                </span>
              </div>

              {/* 3D Road Repair Image Morph */}
              <div className="relative w-full h-48 rounded-xl bg-slate-950 border-2 border-slate-700 flex items-center justify-center overflow-hidden my-auto shadow-inner">
                {/* Damaged Layer */}
                <motion.img
                  src={cityPotholeView}
                  alt="City Pothole View"
                  style={{ opacity: useTransform(repairProgress, [0, 0.6], [1, 0]) }}
                  className="absolute inset-0 w-full h-full object-cover"
                />

                {/* Freshly Repaved Layer */}
                <motion.img
                  src={cityRepairedView}
                  alt="City Repaired View"
                  style={{ opacity: useTransform(repairProgress, [0.3, 0.8], [0, 1]) }}
                  className="absolute inset-0 w-full h-full object-cover"
                />

                <motion.div className="relative z-10 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-emerald-500/80 text-emerald-300 font-mono text-xs font-bold shadow-xl backdrop-blur-md">
                  {repairProgress.get() > 0.7 ? (
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" /> REPAIRED & AUDITED
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-amber-400 animate-pulse">
                      <Hammer className="w-4 h-4" /> REPAVING ASPHALT...
                    </span>
                  )}
                </motion.div>
              </div>

              <div className="w-full pt-2">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
                  <span>REPAIR WORK PROGRESS</span>
                  <span className="text-emerald-400 font-bold">100%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 rounded-full"
                    style={{ width: useTransform(repairProgress, [0, 1], ["0%", "100%"]) }}
                  />
                </div>
              </div>

            </div>

          </div>
        </motion.div>

        <div className="absolute bottom-4 z-20 text-center text-xs font-mono text-slate-400 bg-slate-950/90 px-4 py-1.5 rounded-full border border-slate-800 shadow-xl pointer-events-none">
          <span>Scroll to observe citizen feedback & final city transparency closure</span>
        </div>

      </div>
    </div>
  );
}
