import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ShieldCheck,
  CheckCircle2,
  FileText,
  Building2,
  Sparkles,
  Layers,
  ArrowRight,
  Clock,
  BadgeCheck,
  Tag,
  DollarSign,
  Briefcase,
  LayoutDashboard,
  Search,
} from "lucide-react";

export function Scene2AdminMarketplace() {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Animation Transforms mapped to scroll progress (0 to 1)
  // 1. Desktop Admin Dashboard entrance & token landing (0 -> 0.25)
  const dashboardY = useTransform(scrollYProgress, [0, 0.25], ["60px", "0px"]);
  const dashboardOpacity = useTransform(scrollYProgress, [0, 0.2], [0, 1]);
  const tokenLandingY = useTransform(scrollYProgress, [0, 0.22], ["-100px", "0px"]);
  const tokenLandingScale = useTransform(scrollYProgress, [0, 0.22], [1.4, 1]);

  // 2. Verification Action (0.25 -> 0.55)
  const reportSelected = useTransform(scrollYProgress, [0.25, 0.35], [0, 1]);
  const isVerified = useTransform(scrollYProgress, [0.38, 0.52], [0, 1]);

  // 3. Transformation into Marketplace Project Card (0.55 -> 0.85)
  const morphProgress = useTransform(scrollYProgress, [0.55, 0.75], [0, 1]);
  const marketplaceOpacity = useTransform(scrollYProgress, [0.7, 0.88], [0, 1]);

  return (
    <div ref={containerRef} className="relative h-[320vh] w-full bg-[#080d1a] text-slate-100 border-t border-indigo-950">
      {/* Sticky Fullscreen Scene Viewport */}
      <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col items-center justify-center p-4 sm:p-6">
        
        {/* Background Grid & Anime Glow Effects */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#090e1c] via-[#111827] to-[#030712] pointer-events-none" />
        <div 
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 30% 20%, rgba(99, 102, 241, 0.2), transparent 50%),
                              radial-gradient(circle at 70% 80%, rgba(20, 184, 166, 0.2), transparent 50%)`,
          }}
        />

        {/* ---------------------------------------------------- */}
        {/* SCENE HEADER & CAPTION */}
        {/* ---------------------------------------------------- */}
        <div className="absolute top-6 left-6 right-6 z-20 max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3 bg-slate-900/90 border border-indigo-500/40 px-4 py-2 rounded-2xl shadow-xl backdrop-blur-md">
            <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold">
              2
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-teal-400">
                SCENE 2 — ADMIN VERIFICATION & MARKETPLACE
              </span>
              <h3 className="font-serif font-bold text-sm text-white">
                Admin Verifies Report & Publishes Open Civic Contract
              </h3>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 font-mono text-xs text-teal-300/80 bg-teal-950/60 px-3 py-1.5 rounded-xl border border-teal-800/40">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Automated Verification Pipeline</span>
          </div>
        </div>

        {/* ---------------------------------------------------- */}
        {/* DESKTOP ADMIN DASHBOARD APPLICATION FRAME (NO HUMANS) */}
        {/* ---------------------------------------------------- */}
        <motion.div
          style={{ y: dashboardY, opacity: dashboardOpacity }}
          className="relative z-30 w-full max-w-5xl rounded-3xl bg-slate-950 border-2 border-indigo-900/60 shadow-[0_25px_70px_rgba(15,23,42,0.9)] overflow-hidden flex flex-col h-[560px] max-h-[85vh]"
        >
          {/* Desktop App Window Top Bar */}
          <div className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-rose-500/80" />
              <div className="w-3 h-3 rounded-full bg-amber-500/80" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
              <span className="ml-2 font-mono text-xs text-slate-400 font-bold flex items-center gap-1.5">
                <LayoutDashboard className="w-3.5 h-3.5 text-indigo-400" />
                CivicAudit Admin Portal v2.0 — Nagpur Wards
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded font-bold">
                LEDGER ONLINE
              </span>
              <span>Admin ID: #ADM-774</span>
            </div>
          </div>

          {/* Desktop Application Body Layout */}
          <div className="flex-1 grid grid-cols-12 overflow-hidden">
            
            {/* Left Sidebar Navigation */}
            <div className="col-span-3 bg-slate-900/60 border-r border-slate-800 p-3 space-y-2 hidden md:block">
              <div className="text-[10px] font-mono font-bold text-slate-500 px-2 uppercase">NAVIGATION</div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 font-serif text-xs font-bold">
                  <FileText className="w-4 h-4" /> Incoming Reports
                  <span className="ml-auto bg-amber-500 text-slate-950 text-[9px] font-mono px-1.5 py-0.2 rounded-full font-bold">1</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-400 hover:bg-slate-800 font-serif text-xs font-medium">
                  <Building2 className="w-4 h-4" /> Contract Marketplace
                </div>
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-400 hover:bg-slate-800 font-serif text-xs font-medium">
                  <BadgeCheck className="w-4 h-4" /> SHA-256 Audit Log
                </div>
              </div>
            </div>

            {/* Main Stage Content */}
            <div className="col-span-12 md:col-span-9 p-4 sm:p-6 overflow-y-auto flex flex-col justify-between space-y-4">
              
              {/* Top Incoming Block Banner */}
              <motion.div
                style={{ y: tokenLandingY, scale: tokenLandingScale }}
                className="p-3 rounded-2xl bg-indigo-950/80 border border-indigo-500/40 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 font-mono">
                  <Layers className="w-4 h-4 text-cyan-400 animate-spin" />
                  <span className="text-slate-300 font-bold">SHA-256 Block Received:</span>
                  <span className="text-cyan-300 font-mono">#CIV-85285</span>
                </div>
                <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-[10px] px-2 py-0.5 rounded font-bold">
                  ACTION REQUIRED
                </span>
              </motion.div>

              {/* STAGE A: PENDING REPORT REVIEW & VERIFICATION */}
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                
                {/* Incoming Report Card */}
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                      <span className="font-serif text-xs font-bold text-slate-200">Report #85285</span>
                      {/* Dynamic Verification Status Badge */}
                      <motion.div
                        className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
                        style={{
                          backgroundColor: useTransform(isVerified, [0, 1], ["rgba(245, 158, 11, 0.2)", "rgba(16, 185, 129, 0.2)"]),
                          color: useTransform(isVerified, [0, 1], ["#f59e0b", "#10b981"]),
                          borderColor: useTransform(isVerified, [0, 1], ["rgba(245, 158, 11, 0.4)", "rgba(16, 185, 129, 0.4)"]),
                        }}
                      >
                        {isVerified.get() > 0.5 ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> VERIFIED
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3 animate-spin" /> PENDING VERIFICATION
                          </>
                        )}
                      </motion.div>
                    </div>

                    <h4 className="font-serif font-bold text-sm text-white">Pothole & Road Hazard</h4>
                    <p className="text-[11px] text-slate-400 mt-1">Location: Ward 12 — Sitabuldi, Nagpur</p>

                    {/* AI Budget Assessment Detail */}
                    <div className="mt-3 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] space-y-1">
                      <div className="flex items-center justify-between text-slate-400 font-mono text-[10px]">
                        <span>AI NEURAL ESTIMATE</span>
                        <span className="text-teal-400 font-bold">±1.8% ACCURACY</span>
                      </div>
                      <div className="font-serif font-bold text-slate-100 flex items-center justify-between">
                        <span>Repair Cost:</span>
                        <span className="text-teal-300 font-mono">₹45,000</span>
                      </div>
                    </div>
                  </div>

                  {/* Verification Trigger Button */}
                  <div>
                    <motion.div style={{ opacity: useTransform(isVerified, (v) => 1 - v) }}>
                      <button
                        type="button"
                        className="w-full py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 border border-teal-400/40 shadow-lg"
                      >
                        <span>Reviewing & Verifying Report...</span>
                        <BadgeCheck className="w-4 h-4 animate-bounce" />
                      </button>
                    </motion.div>

                    <motion.div
                      style={{ opacity: isVerified }}
                      className="p-2 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-center font-mono text-[11px] font-bold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Report Verified & Seal Created!</span>
                    </motion.div>
                  </div>
                </div>

                {/* STAGE B: MARKETPLACE PUBLISHING CARD */}
                <motion.div
                  style={{ opacity: morphProgress }}
                  className="p-4 rounded-2xl bg-slate-900 border-2 border-teal-500/60 shadow-xl space-y-3 flex flex-col justify-between relative overflow-hidden"
                >
                  <div className="absolute -right-6 -top-6 w-24 h-24 bg-teal-500/10 rounded-full blur-xl pointer-events-none" />

                  <div>
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                      <span className="font-mono text-[10px] font-bold text-teal-400 flex items-center gap-1">
                        <Tag className="w-3 h-3" /> CONTRACT #CC-2026-12
                      </span>
                      <span className="bg-teal-500/20 text-teal-300 border border-teal-500/40 font-mono text-[9px] px-2 py-0.5 rounded font-bold">
                        OPEN FOR BIDDING
                      </span>
                    </div>

                    <h4 className="font-serif font-bold text-sm text-white">Road Repair & Pothole Patching</h4>
                    <p className="text-[11px] text-slate-400 mt-1">Sitabuldi Sector 3, Ward 12, Nagpur</p>

                    <div className="mt-3 p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 font-mono text-[11px]">
                      <div className="flex items-center justify-between text-slate-400">
                        <span>ALLOCATED BUDGET:</span>
                        <span className="text-emerald-400 font-bold">₹45,000</span>
                      </div>
                      <div className="flex items-center justify-between text-slate-400">
                        <span>BIDDING DEADLINE:</span>
                        <span className="text-slate-200">48 Hours</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <div className="w-full py-2 rounded-xl bg-gradient-to-r from-teal-600 to-indigo-600 text-white font-bold text-xs text-center shadow-lg border border-teal-400/40 flex items-center justify-center gap-1.5">
                      <Briefcase className="w-4 h-4" />
                      <span>Published to Contract Marketplace</span>
                    </div>
                  </div>
                </motion.div>

              </div>

              {/* Bottom Marketplace Live Bar Banner */}
              <motion.div
                style={{ opacity: marketplaceOpacity }}
                className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 text-slate-300 font-mono">
                  <Building2 className="w-4 h-4 text-teal-400" />
                  <span className="font-bold text-white">Contract Marketplace Status:</span>
                  <span className="text-teal-400">1 Open Civic Project Active</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-teal-300 font-bold bg-teal-950/60 border border-teal-500/30 px-3 py-1 rounded-xl">
                  <span>Awaiting Contractor Bids</span>
                  <ArrowRight className="w-3.5 h-3.5 animate-pulse" />
                </div>
              </motion.div>

            </div>
          </div>
        </motion.div>

        {/* Bottom Scene Indicator */}
        <div className="absolute bottom-6 z-20 text-center text-xs font-mono text-slate-400 bg-slate-900/80 px-4 py-1.5 rounded-full border border-slate-800">
          <span>Scroll to observe contractor discovering project & submitting bid</span>
        </div>

      </div>
    </div>
  );
}
