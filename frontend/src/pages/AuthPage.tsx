import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { LanguageSelector } from "@/components/LanguageSelector";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { User } from "@shared/models/auth";

type UserRole = User["role"];

const roleCards = [
  {
    role: "citizen" as const,
    title: "Citizen",
    badge: "REPORT",
    icon: UserIcon,
    defaults: { email: "citizen@gmail.com", password: "citizen123" },
  },
  {
    role: "contractor" as const,
    title: "Contractor",
    badge: "BID",
    icon: Briefcase,
    defaults: { email: "contractor@gmail.com", password: "auditor123" },
  },
  {
    role: "admin" as const,
    title: "Admin",
    badge: "AUDIT",
    icon: ShieldCheck,
    defaults: { email: "admin@gmail.com", password: "admin123" },
  },
];

function DuskLandscape() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 1440 860"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="gate-stitch" width="36" height="14" patternUnits="userSpaceOnUse">
          <path d="M18 1 30 7 18 13 6 7Z" fill="#F2A33A" opacity=".55" />
        </pattern>
        <radialGradient id="dusk-glow">
          <stop offset="0" stopColor="#F2A33A" stopOpacity=".24" />
          <stop offset="1" stopColor="#F2A33A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1440" height="860" fill="#1E2150" />
      <circle cx="720" cy="430" r="370" fill="url(#dusk-glow)" />
      <g fill="#F3E9D7" opacity=".75">
        <circle cx="120" cy="150" r="2" /><circle cx="260" cy="250" r="2.5" />
        <circle cx="430" cy="60" r="2" /><circle cx="1010" cy="80" r="2.5" />
        <circle cx="1200" cy="150" r="2" /><circle cx="1340" cy="70" r="2.5" />
        <circle cx="90" cy="360" r="2" /><circle cx="1360" cy="320" r="2" />
      </g>
      <circle cx="720" cy="430" r="220" fill="#F2A33A" opacity=".12" />
      <circle cx="720" cy="430" r="170" fill="#F2A33A" />
      <path d="M0 560c200-90 360-20 560-60s420-50 620 20 160-20 260-50v390H0Z" fill="#33377A" />
      <path d="M0 640c240-60 480 0 720-40s440-30 720 20v240H0Z" fill="#1A1D4F" />
      <path d="M560 570a160 160 0 0 1 320 0Z" fill="#F3E9D7" />
      <path d="M720 410a160 160 0 0 1 160 160H720Z" fill="#E3D4B8" />
      <rect x="714" y="372" width="12" height="40" fill="#F3E9D7" />
      <circle cx="720" cy="366" r="9" fill="#F3E9D7" />
      <rect x="530" y="570" width="380" height="34" fill="#D9C9A8" />
      <rect y="690" width="1440" height="170" fill="#12143A" />
      <rect y="692" width="1440" height="14" fill="url(#gate-stitch)" />
    </svg>
  );
}

export default function AuthPage() {
  const { login, signUp, isSubmittingAuth, authError } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>("citizen");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const selectedRoleCard = roleCards.find((card) => card.role === selectedRole) ?? roleCards[0];

  const selectRole = (role: UserRole) => {
    const card = roleCards.find((item) => item.role === role);
    setSelectedRole(role);
    setEmail(card?.defaults.email ?? "");
    setPassword(card?.defaults.password ?? "");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = { email, password, role: selectedRole };
    authMode === "login" ? login(payload) : signUp(payload);
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#1E2150] font-sans text-[#F3E9D7]">
      <DuskLandscape />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-4 pb-8 pt-7 sm:px-8 sm:pt-10 lg:px-12">
        <div className="absolute right-4 top-4 z-20 flex items-center gap-2 sm:right-8 sm:top-7">
          <LanguageSelector />
          <ThemeToggle />
        </div>

        <header className="mx-auto mt-10 max-w-4xl text-center sm:mt-4">
          <div className="text-xs font-extrabold tracking-[.22em] text-[#F2A33A] sm:text-sm">CIVICAUDIT · NAGPUR</div>
          <h1 className="mt-3 font-serif text-4xl font-bold leading-[1.04] text-[#F3E9D7] sm:text-5xl md:text-6xl">
            Three roles. One public record.
          </h1>
          <p className="mt-3 text-sm text-[#D9D3E8] sm:text-base">
            Every report, bid and audit becomes a verified block anyone can check.
          </p>
        </header>

        <section aria-label="Choose your role" className="mx-auto mt-auto flex w-full max-w-[666px] items-end justify-center gap-2 pt-10 sm:gap-4 sm:pt-16">
          {roleCards.map((card) => {
            const active = selectedRole === card.role;
            const Icon = card.icon;
            return (
              <button
                type="button"
                key={card.role}
                aria-pressed={active}
                onClick={() => selectRole(card.role)}
                className={`relative flex h-[118px] min-w-0 flex-1 flex-col items-center justify-end gap-0.5 rounded-t-[80px] border-2 px-1 pb-4 transition duration-200 hover:-translate-y-2 sm:h-[150px] sm:rounded-t-[105px] sm:pb-[18px] ${
                  active
                    ? "border-[#F2A33A] bg-[#F2A33A] text-[#1E2150]"
                    : "border-[#6A6FC4] bg-[#23265E] text-[#F3E9D7] hover:border-[#F2A33A]"
                }`}
              >
                <Icon className="mb-1 h-6 w-6 sm:h-8 sm:w-8" strokeWidth={1.8} />
                <span className="text-base font-extrabold sm:text-xl">{card.title}</span>
                <span className="text-[10px] font-extrabold tracking-[.16em] sm:text-xs">{card.badge}</span>
              </button>
            );
          })}
        </section>

        <section className="mx-auto mt-4 w-full max-w-[1100px] rounded-[20px] bg-[#F3E9D7] p-4 text-[#1E2150] shadow-2xl sm:mt-4 sm:px-6 sm:py-4">
          <div className="mb-3 flex items-center justify-between gap-3 sm:hidden">
            <span className="flex items-center gap-1.5 text-xs font-bold"><CheckCircle2 className="h-4 w-4 text-emerald-700" /> Secure portal</span>
            <button
              type="button"
              onClick={() => {
                setEmail(selectedRoleCard.defaults.email);
                setPassword(selectedRoleCard.defaults.password);
              }}
              className="text-xs font-bold text-[#9A3412] underline"
            >
              Fill demo login
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] sm:gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="auth-email" className="text-xs font-extrabold">Email</label>
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                className="h-11 rounded-[10px] border border-[#8589B2] bg-white px-3.5 text-sm text-[#1E2150] placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-[#6A6FC4]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="auth-password" className="text-xs font-extrabold">Password</label>
              <div className="relative">
                <Input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={authMode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter password"
                  required
                  className="h-11 rounded-[10px] border border-[#8589B2] bg-white px-3.5 pr-10 text-sm text-[#1E2150] placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-[#6A6FC4]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#1E2150]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button
              type="submit"
              disabled={isSubmittingAuth}
              className="h-12 rounded-xl bg-[#1E2150] px-5 text-sm font-extrabold text-[#F3E9D7] hover:bg-[#2D3272] sm:mb-0"
            >
              {isSubmittingAuth ? "Please wait…" : <>{authMode === "login" ? `Enter as ${selectedRoleCard.title}` : `Create ${selectedRoleCard.title} account`}<ArrowRight className="ml-2 h-4 w-4" /></>}
            </Button>
            <div className="flex items-center justify-between gap-4 text-xs font-bold sm:flex-col sm:items-start sm:gap-1.5 sm:pb-1">
              <button
                type="button"
                onClick={() => setAuthMode((mode) => mode === "login" ? "signup" : "login")}
                className="text-[#9A3412] underline underline-offset-2"
              >
                {authMode === "login" ? "Create account" : "Back to log in"}
              </button>
              <span className="text-[#655C68]">{authMode === "login" ? "Secure sign in" : "New account"}</span>
            </div>
            {authError && (
              <div role="alert" className="rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-800 sm:col-span-4">
                {authError.message}
              </div>
            )}
          </form>
          <div className="mt-3 hidden items-center justify-between text-[10px] font-bold tracking-[.14em] text-[#655C68] sm:flex">
            <span>SHA-256 LEDGER ACTIVE · 30 WARDS COVERED</span>
            <button
              type="button"
              onClick={() => {
                setEmail(selectedRoleCard.defaults.email);
                setPassword(selectedRoleCard.defaults.password);
              }}
              className="tracking-normal underline underline-offset-2 hover:text-[#9A3412]"
            >
              Fill demo credentials for {selectedRoleCard.title}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
