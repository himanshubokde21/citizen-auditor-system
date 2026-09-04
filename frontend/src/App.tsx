import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { hasStoredAuthSession, useAuth } from "@/hooks/use-auth";
import { useCurrentUser } from "@/hooks/use-user-profile";
import { Layout } from "@/components/Layout";
import { Loader2 } from "lucide-react";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";

import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/AuthPage";
import LandingPage from "@/pages/LandingPage";
import Dashboard from "@/pages/Dashboard";
import CreateReport from "@/pages/CreateReport";
import PublicLedger from "@/pages/PublicLedger";
import ContractMarketplace from "@/pages/ContractMarketplace";
import AdminMap from "@/pages/AdminMap"; 
import { RoleSelection } from "@/pages/RoleSelection";
import TransparencyAnalytics from "@/pages/TransparencyAnalytics";
import AntiCorruption from "@/pages/AntiCorruption";
import AdminUserGuide from "@/pages/AdminUserGuide";

function AuthenticatedApp() {
  const { data: currentUserData, isLoading } = useCurrentUser();

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!currentUserData?.profile?.role) {
    return <RoleSelection />;
  }

  const isAdmin = currentUserData?.profile?.role === "admin";

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/create-report" component={CreateReport} />
        <Route path="/public-ledger" component={PublicLedger} />
        <Route path="/contracts" component={ContractMarketplace} />
        {isAdmin && <Route path="/admin/map" component={AdminMap} />}
        {isAdmin && <Route path="/admin/anti-corruption" component={AntiCorruption} />}
        {isAdmin && <Route path="/admin/user-guide" component={AdminUserGuide} />}
        {isAdmin && <Route path="/transparency" component={TransparencyAnalytics} />}
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function Router() {
  const { user, isLoading } = useAuth({ restoreSession: hasStoredAuthSession() });

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <Switch>
        <Route path="/auth" component={AuthPage} />
        <Route path="/landing" component={LandingPage} />
        <Route path="/" component={LandingPage} />
        <Route component={LandingPage} />
      </Switch>
    );
  }

  return (
    <Switch>
      <Route path="/auth">
        <Redirect to="/dashboard" />
      </Route>
      <Route path="/landing" component={LandingPage} />
      <Route component={AuthenticatedApp} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <TooltipProvider>
            <Router />
            <Toaster />
          </TooltipProvider>
        </LanguageProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;