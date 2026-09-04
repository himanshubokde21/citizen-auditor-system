import { FormEvent, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import {
  ArrowRight,
  Briefcase,
  ShieldCheck,
  User as UserIcon,
  Sparkles,
  Lock,
  BadgeCheck,
  Eye,
  EyeOff,
  Copy,
  CheckCircle2,
  FileText,
  Building2,
  Loader2,
} from "lucide-react";
import { LanguageSelector } from "@/components/LanguageSelector";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { User } from "@shared/models/auth";

type UserRole = User["role"];

const roleCards = [
  {
    role: "citizen" as const,
    title: "Citizen",
    icon: UserIcon,
    badge: "REPORT & TRACK",
    subtitle: "Submit issues & track progress",
    circleBg: "bg-teal-100 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300",
    borderActive: "border-teal-500 ring-2 ring-teal-500/20 bg-teal-50/50 dark:bg-teal-950/40",
    defaults: { email: "citizen@gmail.com", password: "citizen123" },
  },
  {
    role: "contractor" as const,
    title: "Contractor",
    icon: Briefcase,
    badge: "BID & EXECUTE",
    subtitle: "Bid on open civic projects",
    circleBg: "bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300",
    borderActive: "border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/50 dark:bg-amber-950/40",
    defaults: { email: "contractor@gmail.com", password: "auditor123" },
  },
  {
    role: "admin" as const,
    title: "Admin",
    icon: ShieldCheck,
    badge: "AUDIT & ALLOCATE",
    subtitle: "Verify reports & allocate funds",
    circleBg: "bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300",
    borderActive: "border-purple-500 ring-2 ring-purple-500/20 bg-purple-50/50 dark:bg-purple-950/40",
    defaults: { email: "admin@gmail.com", password: "admin123" },
  },
];

const featuresList = [
  {
    icon: FileText,
    title: "Citizen Issue Reporting",
    desc: "Direct submission of ward issues with geotagging and real-time status tracking.",
  },
  {
    icon: Building2,
    title: "Transparent Bidding Vault",
    desc: "Open contractor bidding system to eliminate cost manipulation and corruption.",
  },
  {
    icon: Lock,
    title: "Cryptographic SHA-256 Ledger",
    desc: "Immutable block verification ensuring public accountability across all 30 Nagpur wards.",
  },
];

export default function AuthPage() {
  const { login, signUp, isSubmittingAuth, authError } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>("citizen");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("citizen@gmail.com");
  const [password, setPassword] = useState("citizen123");
  const [showPassword, setShowPassword] = useState(false);

  const selectedRoleCard = useMemo(
    () => roleCards.find((card) => card.role === selectedRole) || roleCards[0],
    [selectedRole]
  );

  const selectRole = (role: UserRole) => {
    const card = roleCards.find((item) => item.role === role);
    setSelectedRole(role);
    setEmail(card?.defaults.email ?? "");
    setPassword(card?.defaults.password ?? "");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedRole) return;
    const payload = { email, password, role: selectedRole };
    authMode === "login" ? login(payload) : signUp(payload);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6 lg:p-10 font-sans transition-colors duration-300">
      {/* Container Layout */}
      <div className="w-full max-w-[1200px] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden grid lg:grid-cols-12">
        
        {/* LEFT PANEL: Branding & Capability Highlights */}
        <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950 text-white relative overflow-hidden">
          {/* Subtle Background Pattern */}
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#14b8a6_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

          {/* Top Brand Pill */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-800/80 border border-teal-500/30 rounded-2xl px-3.5 py-2 shadow-sm backdrop-blur-md">
              <div className="w-8 h-8 rounded-xl bg-teal-500 text-slate-950 flex items-center justify-center font-bold shadow-md">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="font-serif font-bold text-xl text-white tracking-wide">CivicAudit</span>
              <span className="bg-teal-500/20 border border-teal-400/40 text-teal-300 text-[10px] font-mono px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">
                Nagpur 2.0
              </span>
            </div>
          </div>

          {/* Core Hero Heading */}
          <div className="relative z-10 my-8 sm:my-12">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-mono mb-4">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Nagpur Civic Intelligence Network</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white">
              Public Transparency <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-emerald-200 to-cyan-300">
                Secured by Audit
              </span>
            </h1>
            <p className="mt-4 text-sm text-slate-300/80 max-w-md leading-relaxed">
              Empowering citizens, contractors, and city administrators with immutable audit trails across all 30 Nagpur Wards.
            </p>

            {/* Feature Cards List */}
            <div className="mt-8 space-y-3.5">
              {featuresList.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <div key={idx} className="flex items-start gap-3.5 p-3 rounded-2xl bg-slate-800/40 border border-slate-700/50 backdrop-blur-sm">
                    <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center shrink-0 border border-teal-500/30">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-serif text-xs font-bold text-slate-100">{feat.title}</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{feat.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Security Badges */}
          <div className="relative z-10 pt-6 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono">
            <span className="flex items-center gap-1.5 text-teal-400">
              <BadgeCheck className="w-4 h-4" /> SHA-256 Ledger Active
            </span>
            <span className="bg-slate-800/80 border border-slate-700 px-2.5 py-1 rounded-lg text-[10px] text-slate-300 font-bold">
              30 Wards Covered
            </span>
          </div>
        </div>

        {/* RIGHT PANEL: Auth Card Form */}
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between bg-white dark:bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800">
          
          {/* Header Controls Toolbar */}
          <div className="flex items-center justify-between gap-2 mb-8">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-500" />
                Secure Portal
              </span>
            </div>

            <div className="flex items-center gap-2">
              <LanguageSelector />
              <ThemeToggle />
            </div>
          </div>

          {/* Main Form Content */}
          <div className="flex-1 flex flex-col justify-center">
            
            {/* Title Header */}
            <div className="text-center mb-6">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Welcome to CivicAudit
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Select your role to sign in or create an account
              </p>
            </div>

            {/* Role Cards Selector */}
            <div className="grid grid-cols-3 gap-2.5 mb-5">
              {roleCards.map((card) => {
                const isSelected = selectedRole === card.role;
                const Icon = card.icon;
                return (
                  <button
                    type="button"
                    key={card.role}
                    onClick={() => selectRole(card.role)}
                    className={`flex flex-col items-center text-center p-3 rounded-2xl border transition-all duration-200 ${
                      isSelected
                        ? card.borderActive
                        : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/70 hover:border-teal-400 dark:hover:border-teal-500"
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center mb-2 ${card.circleBg}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="font-serif font-bold text-xs text-slate-900 dark:text-slate-100">
                      {card.title}
                    </span>
                    <span className="text-[9px] font-mono font-bold uppercase tracking-tight text-slate-400 mt-0.5">
                      {card.badge.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Fill Demo Credentials Pill Button */}
            <div className="mb-5">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEmail(selectedRoleCard.defaults.email);
                  setPassword(selectedRoleCard.defaults.password);
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono text-xs font-semibold h-9 flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Fill Demo ({selectedRoleCard.title}) Credentials</span>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
              </Button>
            </div>

            {/* Log-in / Create-account Toggle Bar */}
            <div className="flex items-center justify-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-3 mb-5">
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className={`font-semibold text-xs transition-colors ${
                  authMode === "login"
                    ? "text-teal-600 dark:text-teal-400 font-bold border-b-2 border-teal-500 pb-1"
                    : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                }`}
              >
                Log In
              </button>

              <div
                onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
                className="w-10 h-5 rounded-full bg-teal-500/20 border border-teal-500/40 p-0.5 cursor-pointer flex items-center transition-all"
              >
                <div
                  className={`w-4 h-4 rounded-full bg-teal-600 dark:bg-teal-400 shadow-sm transition-transform ${
                    authMode === "signup" ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </div>

              <button
                type="button"
                onClick={() => setAuthMode("signup")}
                className={`font-semibold text-xs transition-colors ${
                  authMode === "signup"
                    ? "text-teal-600 dark:text-teal-400 font-bold border-b-2 border-teal-500 pb-1"
                    : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Auth Input Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Email Address
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-teal-500"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-teal-500 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {authError && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-2.5 text-xs text-red-600 dark:text-red-400 font-medium text-center">
                  {authError.message}
                </div>
              )}

              {/* Primary Sign In Button */}
              <Button
                type="submit"
                disabled={isSubmittingAuth}
                className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-600 text-white font-bold text-sm shadow-lg shadow-teal-500/20 flex items-center justify-center gap-2 mt-2 transition-colors"
              >
                {isSubmittingAuth ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{authMode === "login" ? "Sign In as " + selectedRoleCard.title : "Create " + selectedRoleCard.title + " Account"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

