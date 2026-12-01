import React from "react";
import { useLocation } from "wouter";
import { Scene1CityReport } from "@/components/landing/Scene1CityReport";
import { Scene2AdminMarketplace } from "@/components/landing/Scene2AdminMarketplace";
import { Scene3ContractorExecution } from "@/components/landing/Scene3ContractorExecution";
import { Scene4CitizenFeedback } from "@/components/landing/Scene4CitizenFeedback";
import { LanguageSelector } from "@/components/LanguageSelector";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { ShieldCheck, LogIn, Sparkles, Layers, ArrowRight } from "lucide-react";

export default function LandingPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-amber-400 selection:text-slate-950">
      
      {/* ---------------------------------------------------- */}
      {/* STICKY TOP HEADER NAVBAR */}
      {/* ---------------------------------------------------- */}
      <header className="sticky top-0 z-50 w-full bg-slate-950/80 backdrop-blur-xl border-b border-indigo-900/40 px-4 sm:px-8 py-3 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Brand Identity */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <div className="w-9 h-9 rounded-xl bg-teal-500 text-slate-950 flex items-center justify-center font-bold shadow-lg shadow-teal-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-serif font-bold text-lg text-white tracking-wide leading-none">CivicAudit</span>
                <span className="bg-teal-500/20 border border-teal-400/40 text-teal-300 text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase">
                  Nagpur 2.0
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Public Transparency Engine</span>
            </div>
          </div>

          {/* Center Story Indicator Badge */}
          <div className="hidden md:flex items-center gap-2 bg-slate-900 border border-indigo-800/60 rounded-full px-3 py-1 text-xs font-mono text-indigo-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Interactive Story Mode: All 4 Scenes Active</span>
          </div>

          {/* Right Action Toolbar */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2">
              <LanguageSelector />
              <ThemeToggle />
            </div>

            <Button
              onClick={() => setLocation("/auth")}
              className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs px-4 h-9 shadow-md flex items-center gap-1.5 border border-teal-400/30 transition-all"
            >
              <span>Sign In / Register</span>
              <LogIn className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </header>

      {/* ---------------------------------------------------- */}
      {/* HERO INTRO SECTION */}
      {/* ---------------------------------------------------- */}
      <section className="relative pt-12 pb-8 px-4 text-center max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-950 border border-indigo-800 text-indigo-300 text-xs font-mono mb-4">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Watch the System Work in Real Time</span>
        </div>

        <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
          How Civic Audit Transforms <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-indigo-200 to-cyan-300">
            City Infrastructure & Trust
          </span>
        </h1>

        <p className="mt-4 text-sm sm:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Scroll through the continuous product story below to observe how an issue in Nagpur is reported, verified, auctioned to contractors, repaired, and transparently completed.
        </p>
      </section>

      {/* ---------------------------------------------------- */}
      {/* CONTINUOUS 4-SCENE PRODUCT STORY */}
      {/* ---------------------------------------------------- */}
      <main className="w-full">
        <Scene1CityReport />
        <Scene2AdminMarketplace />
        <Scene3ContractorExecution />
        <Scene4CitizenFeedback />
      </main>

      {/* ---------------------------------------------------- */}
      {/* FULL NARRATIVE CONCLUSION FOOTER */}
      {/* ---------------------------------------------------- */}
      <section className="py-16 px-4 bg-slate-950 border-t border-slate-800 text-center relative z-20">
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 mx-auto flex items-center justify-center">
            <Layers className="w-6 h-6" />
          </div>

          <h3 className="font-serif text-xl font-bold text-white">
            Full Civic Audit Story Complete
          </h3>

          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            The full continuous cycle — from pothole observation to citizen report, admin verification, contractor bidding, road repair, and citizen feedback — is sealed on the SHA-256 public audit ledger.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              onClick={() => setLocation("/auth")}
              className="w-full sm:w-auto h-11 px-6 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg"
            >
              <span>Launch Civic Audit Portal</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </section>

    </div>
  );
}
