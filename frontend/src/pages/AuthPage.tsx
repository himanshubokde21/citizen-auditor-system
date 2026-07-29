import { FormEvent, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { Briefcase, ShieldCheck, User as UserIcon } from "lucide-react";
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
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-serif font-bold text-foreground mb-2">Welcome to CivicAudit</h1>
          <p className="text-muted-foreground">Select your role to continue to the platform.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {roleCards.map(({ role, title, icon: Icon, className, copy }) => (
            <Card key={role} className={`hover:border-primary cursor-pointer transition-all hover:shadow-lg ${selectedRole === role ? "border-primary shadow-lg" : ""}`} onClick={() => selectRole(role)}>
              <CardHeader className="text-center pb-2">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${className}`}>
                  <Icon className="w-8 h-8" />
                </div>
                <CardTitle>{title}</CardTitle>
              </CardHeader>
              <CardContent className="text-center text-sm text-muted-foreground">{copy}</CardContent>
            </Card>
          ))}
        </div>

        {selectedRoleCard && (
          <Card className="mt-6 transition-all shadow-lg">
            <CardHeader className="text-center pb-2">
              <CardTitle>{selectedRoleCard.title} Access</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="login">Login</TabsTrigger>
                  <TabsTrigger value="signup">Sign Up</TabsTrigger>
                </TabsList>
                {(["login", "signup"] as const).map((mode) => (
                  <TabsContent key={mode} value={mode}>
                    <form className="space-y-4 pt-4" onSubmit={submit(mode)}>
                      <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" required />
                      <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" required />
                      {authError && <p className="text-sm text-destructive">{authError.message}</p>}
                      <Button size="lg" className="w-full text-base h-12 shadow-md hover:shadow-lg transition-all" disabled={isSubmittingAuth}>
                        {mode === "login" ? "Login" : "Sign Up"}
                      </Button>
                    </form>
                  </TabsContent>
                ))}
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
