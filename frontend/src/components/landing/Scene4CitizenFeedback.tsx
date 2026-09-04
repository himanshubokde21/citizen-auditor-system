import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ShieldCheck,
  Star,
  CheckCircle2,
  Send,
  MessageSquare,
  Sparkles,
  Award,
} from "lucide-react";

import cityRepairedView from "@/assets/city_repaired_view.jpg";

export function Scene4CitizenFeedback() {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const phoneY = useTransform(scrollYProgress, [0, 0.25], ["80px", "0px"]);
  const phoneOpacity = useTransform(scrollYProgress, [0, 0.2], [0, 1]);
  const starsFilled = useTransform(scrollYProgress, [0.25, 0.45], [0, 5]);
  const textTyped = useTransform(scrollYProgress, [0.35, 0.52], [0, 1]);
  const isFeedbackSubmitted = useTransform(scrollYProgress, [0.55, 0.72], [0, 1]);
  const cityZoomOutScale = useTransform(scrollYProgress, [0.75, 1], [0.8, 1]);
  const cityOpacity = useTransform(scrollYProgress, [0.75, 0.9], [0, 1]);

  return (
    <div ref={containerRef} className="relative h-[340vh] w-full bg-[#060913] text-slate-100 border-t border-indigo-950">
      <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col items-center justify-center p-4 sm:p-6">
        
        <div className="absolute inset-0 bg-gradient-to-b from-[#070c18] via-[#0f172a] to-[#020617] pointer-events-none" />

        {/* SCENE HEADER */}
        <div className="absolute top-6 left-6 right-6 z-20 max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3 bg-slate-900/90 border border-emerald-500/40 px-4 py-2 rounded-2xl shadow-xl backdrop-blur-md">
            <div className="w-8 h-8 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-bold">
              4
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                SCENE 4 — CITIZEN FEEDBACK & FULL TRANSPARENCY
              </span>
              <h3 className="font-serif font-bold text-sm text-white">
                Citizen Provides Feedback & Civic Trust Cycle Completes
              </h3>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 font-mono text-xs text-emerald-300/80 bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-800/40">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>100% Accountable Civic Audit</span>
          </div>
        </div>

        {/* STAGE A: CITIZEN MOBILE FEEDBACK FORM */}
        <motion.div
          style={{ y: phoneY, opacity: phoneOpacity }}
          className="relative z-30 w-full max-w-[360px] px-4 my-auto"
        >
          <div className="w-full rounded-[2.5rem] bg-slate-950 border-4 border-emerald-500/60 shadow-[0_20px_60px_rgba(16,185,129,0.3)] p-3 text-slate-100 relative overflow-hidden backdrop-blur-2xl">
            
            <div className="w-28 h-4 bg-slate-900 rounded-b-xl mx-auto mb-3 border-x border-b border-indigo-950 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-slate-950 border border-emerald-900/60" />
            </div>

            <div className="rounded-[1.8rem] bg-slate-900 border border-slate-800 p-4 space-y-3 relative min-h-[440px] flex flex-col justify-between">
              
              <div className="p-2.5 rounded-2xl bg-indigo-950 border border-indigo-500/50 shadow-md flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-bold shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <span className="block font-serif font-bold text-xs text-white leading-tight">CivicAudit Notification</span>
                  <span className="text-[10px] text-emerald-300 font-mono">Project #CC-2026-12 Completed!</span>
                </div>
              </div>

              <div className="flex-1 space-y-3">
                <div className="text-center">
                  <h4 className="font-serif text-sm font-bold text-slate-100">Rate Project Quality</h4>
                  <p className="text-[10px] text-slate-400">Your feedback seals the public audit trail</p>
                </div>

                <div className="flex items-center justify-center gap-1.5 py-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <motion.div
                      key={star}
                      style={{
                        scale: starsFilled.get() >= star ? 1.2 : 1,
                        color: starsFilled.get() >= star ? "#f59e0b" : "#475569",
                      }}
                      className="transition-all"
                    >
                      <Star className="w-6 h-6 fill-current" />
                    </motion.div>
                  ))}
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <span className="text-[9px] font-mono font-bold text-slate-400 flex items-center gap-1">
                    <MessageSquare className="w-3 h-3 text-indigo-400" /> CITIZEN VERDICT
                  </span>
                  <motion.p style={{ opacity: textTyped }} className="font-sans text-xs text-slate-200 leading-snug">
                    "Pothole repaired smoothly & ahead of schedule in Ward 12! Verified."
                  </motion.p>
                </div>
              </div>

              <div>
                <motion.div style={{ opacity: useTransform(isFeedbackSubmitted, (v) => 1 - v) }}>
                  <button
                    type="button"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg flex items-center justify-center gap-1.5"
                  >
                    <span>Submit Citizen Feedback</span>
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </motion.div>

                <motion.div
                  style={{ opacity: isFeedbackSubmitted }}
                  className="p-3 rounded-xl bg-emerald-950 border border-emerald-500/60 text-emerald-300 text-center font-mono text-xs font-bold space-y-1 shadow-lg"
                >
                  <div className="flex items-center justify-center gap-1.5 text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Feedback Submitted & Sealed ✓</span>
                  </div>
                  <p className="text-[9px] text-emerald-400/80 font-mono">
                    SHA-256 Block #CIV-85285 Immutable & Public
                  </p>
                </motion.div>
              </div>

            </div>
          </div>
        </motion.div>

        {/* STAGE B: FULL RESTORED 3D CITY MAP REVEAL */}
        <motion.div
          style={{ opacity: cityOpacity, scale: cityZoomOutScale }}
          className="absolute inset-0 z-40 bg-[#070c18] flex flex-col items-center justify-center p-6 text-center"
        >
          <div className="max-w-3xl w-full space-y-4">
            <div className="inline-flex items-center gap-2 bg-emerald-950/90 border border-emerald-500/60 text-emerald-300 px-4 py-1.5 rounded-full text-xs font-mono font-bold shadow-lg">
              <Award className="w-4 h-4 text-amber-400" />
              <span>CIVIC AUDIT CYCLE COMPLETE</span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              A Transparent City <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300">
                Where Systems Build Trust
              </span>
            </h2>

            {/* RESTORED 3D CITY MAP IMAGE */}
            <div className="relative w-full max-w-2xl mx-auto aspect-[16/9] sm:h-[320px] rounded-3xl overflow-hidden border-2 border-emerald-500/60 shadow-2xl my-4 flex items-center justify-center">
              <img
                src={cityRepairedView}
                alt="Repaired 3D City Intersection"
                className="w-full h-full object-cover object-[center_50%]"
              />
              <div className="absolute inset-0 bg-slate-950/10" />
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-xl bg-emerald-950/90 border border-emerald-500/80 text-emerald-300 font-mono text-xs font-bold shadow-xl backdrop-blur-md flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>NAGPUR WARD 12 ROAD HAZARD RESOLVED & SEALED</span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              From issue reporting to contractor selection, project execution, and citizen feedback — every step is verified on the SHA-256 public ledger.
            </p>
          </div>
        </motion.div>

        <div className="absolute bottom-4 z-50 text-center text-xs font-mono text-slate-400 bg-slate-950/90 px-4 py-1.5 rounded-full border border-slate-800 shadow-xl pointer-events-none">
          <span>Full Product Story Complete — 4/4 Scenes Active</span>
        </div>

      </div>
    </div>
  );
}
