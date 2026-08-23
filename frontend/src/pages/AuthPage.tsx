import { FormEvent, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { ArrowRight, Briefcase, CheckCircle2, ShieldCheck, User as UserIcon } from "lucide-react";
import { NagpurConstellation } from "@/components/NagpurConstellation";
import type { User } from "@shared/models/auth";

type UserRole = User["role"];

const roleCards = [
  { role: "citizen" as const, title: "Citizen", icon: UserIcon, className: "bg-blue-100 text-blue-600", copy: "Report issues, track progress, and rate completed work. Be the eyes of your community.", defaults: { email: "citizen@gmail.com", password: "citizen123" } },
  { role: "contractor" as const, title: "Contractor", icon: Briefcase, className: "bg-orange-100 text-orange-600", copy: "Find government contracts, update work status, and build your reputation.", defaults: { email: "contractor@gmail.com", password: "auditor123" } },
  { role: "admin" as const, title: "Admin", icon: ShieldCheck, className: "bg-purple-100 text-purple-600", copy: "Verify reports, assign contracts, allocate budgets, and monitor analytics.", defaults: { email: "admin@gmail.com", password: "admin123" } },
];

export default function AuthPage() {
  const { login, signUp, isSubmittingAuth, authError } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const selectedRoleCard = useMemo(() => roleCards.find((card) => card.role === selectedRole), [selectedRole]);

  const selectRole = (role: UserRole) => {
    const card = roleCards.find((item) => item.role === role);
    setSelectedRole(role);
    setEmail(card?.defaults.email ?? "");
    setPassword(card?.defaults.password ?? "");
  };

  const submit = (mode: "login" | "signup") => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedRole) return;
    const payload = { email, password, role: selectedRole };
    mode === "login" ? login(payload) : signUp(payload);
  };

  return (
    <div className="min-h-screen bg-background px-4 py-5 md:px-8 md:py-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl overflow-hidden border border-border bg-card shadow-2xl shadow-primary/5 lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative hidden overflow-hidden bg-primary px-10 py-10 text-primary-foreground lg:flex lg:flex-col">
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.12) 1px, transparent 1px)", backgroundSize: "42px 42px" }} />
          <div className="relative flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center border border-white/20 bg-white/10"><ShieldCheck className="h-5 w-5" /></div>
            <div>
              <p className="font-serif text-xl font-bold">CivicAudit</p>
              <p className="font-mono text-[9px] uppercase tracking-[.2em] text-white/60">Nagpur civic intelligence</p>
            </div>
          </div>
          <div className="auth-hero-copy absolute left-10 right-10 top-24 bottom-8">
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[.25em] text-accent">Nagpur civic intelligence platform</p>
            <h1 className="max-w-xl font-serif text-5xl font-semibold leading-[1.02] tracking-tight">From <span className="text-accent">Nagpur.</span><br />For <span className="text-accent">Nagpur.</span></h1>
            <p className="mt-6 max-w-md text-sm leading-6 text-white/65">Every complaint. Every project. Every citizen. One accountable city.</p>
            <div className="auth-hero-stats mt-10 flex items-center gap-5 border-t border-white/15 pt-5 text-xs text-white/65">
              <span><strong className="block font-mono text-lg text-white">24</strong> wards connected</span>
              <span><strong className="block font-mono text-lg text-white">SHA-256</strong> audit trail</span>
            </div>
          </div>
          <div className="auth-hero-signal absolute inset-0 z-[1]"><NagpurConstellation /></div>
        </section>

        <section className="auth-access-panel flex items-center justify-center px-5 py-10 text-white sm:px-10">
          <div className="w-full max-w-md">
            <div className="mb-8 lg:hidden">
              <div className="mb-6 flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center bg-primary text-primary-foreground"><ShieldCheck className="h-5 w-5" /></div>
                <div><p className="font-serif text-xl font-bold">CivicAudit</p><p className="font-mono text-[9px] uppercase tracking-[.2em] text-muted-foreground">Nagpur civic intelligence</p></div>
              </div>
            </div>
            <div className="mb-8">
               <p className="mb-2 font-mono text-[10px] uppercase tracking-[.22em] text-white/35">Secure access / 01</p>
              <h2 className="font-serif text-3xl font-semibold tracking-tight">Choose how you contribute.</h2>
               <p className="mt-2 text-sm leading-6 text-white/60">Your role shapes the tools and civic records you can access.</p>
            </div>

            <div className="grid gap-3">
              {roleCards.map(({ role, title, icon: Icon, className, copy }) => (
                <button
                  type="button"
                  key={role}
                  aria-pressed={selectedRole === role}
                   className={`group flex w-full items-center gap-4 border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/[.08] focus-visible:outline-none ${selectedRole === role ? "border-accent bg-accent/[.08] shadow-md shadow-black/20" : "border-white/15 bg-white/[.015]"}`}
                  onClick={() => selectRole(role)}
                >
                  <span className={`grid h-11 w-11 shrink-0 place-items-center ${className}`}><Icon className="h-5 w-5" /></span>
                   <span className="min-w-0 flex-1"><span className="block font-serif font-semibold">{title}</span><span className="mt-1 block text-xs leading-5 text-white/60">{copy}</span></span>
                  {selectedRole === role ? <CheckCircle2 className="h-5 w-5 shrink-0 text-accent" /> : <ArrowRight className="h-4 w-4 shrink-0 text-white/55 transition-transform group-hover:translate-x-1" />}
                </button>
              ))}
            </div>

            {selectedRoleCard && (
              <Card className="auth-access-card mt-6 border-white/15 bg-white/[.04] text-white shadow-xl shadow-black/20">
                <CardHeader className="pb-3"><CardTitle className="font-serif text-xl">{selectedRoleCard.title} access</CardTitle></CardHeader>
                <CardContent>
                   <Tabs defaultValue="login" className="w-full">
                     <TabsList className="grid w-full grid-cols-2 bg-white/[.08]"><TabsTrigger value="login" className="data-[state=active]:bg-white/15 data-[state=active]:text-white">Log in</TabsTrigger><TabsTrigger value="signup" className="data-[state=active]:bg-white/15 data-[state=active]:text-white">Create account</TabsTrigger></TabsList>
                    {(["login", "signup"] as const).map((mode) => (
                      <TabsContent key={mode} value={mode}>
                        <form className="space-y-4 pt-4" onSubmit={submit(mode)}>
                           <label className="block text-xs font-semibold uppercase tracking-wider text-white/55">Email address<Input className="mt-2 h-11 border-white/15 bg-black/15 text-white placeholder:text-white/30" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
                           <label className="block text-xs font-semibold uppercase tracking-wider text-white/55">Password<Input className="mt-2 h-11 border-white/15 bg-black/15 text-white placeholder:text-white/30" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required /></label>
                          {authError && <p role="alert" className="text-sm text-destructive">{authError.message}</p>}
                           <Button size="lg" className="h-12 w-full gap-2 bg-accent text-accent-foreground text-base shadow-lg shadow-accent/15 hover:bg-accent/90" disabled={isSubmittingAuth}>{mode === "login" ? "Enter CivicAudit" : "Create account"}<ArrowRight className="h-4 w-4" /></Button>
                        </form>
                      </TabsContent>
                    ))}
                  </Tabs>
                </CardContent>
              </Card>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
