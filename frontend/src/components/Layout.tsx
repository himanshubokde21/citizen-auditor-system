import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useCurrentUser } from "@/hooks/use-user-profile";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  LogOut,
  ShieldCheck,
  Map as MapIcon,
  Menu,
  BarChart2,
  ShieldAlert,
  BookOpen,
  Radio,
} from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLanguage } from "@/contexts/LanguageContext";
import { ThemeToggle } from "@/components/ThemeToggle";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { logout } = useAuth();
  const { data: userData } = useCurrentUser();
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useLanguage();

  const role = userData?.profile?.role;

  const NavLink = ({ href, icon: Icon, children }: { href: string; icon: any; children: ReactNode }) => {
    const isActive = location === href;
    return (
      <Link href={href} className={`
        flex items-center gap-3 px-4 py-2 rounded-md transition-colors font-medium
        ${isActive 
          ? "bg-primary text-primary-foreground" 
          : "text-muted-foreground hover:bg-muted hover:text-foreground"}
      `}
      onClick={() => setIsOpen(false)}
      >
        <Icon className="w-5 h-5" />
        {children}
      </Link>
    );
  };

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-6 border-b">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center bg-primary text-primary-foreground shadow-lg shadow-primary/15">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-serif font-bold tracking-tight">CivicAudit</h1>
            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">Nagpur civic intelligence</p>
          </div>
        </div>
        <div className="mt-5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          <Radio className="h-3 w-3 text-accent" /> Network online · 24 wards
        </div>
      </div>

      <nav aria-label="Main navigation" className="flex-1 px-3 py-5 space-y-1">
        <NavLink href="/" icon={LayoutDashboard}>{t("dashboard")}</NavLink>
        
        {role === "admin" && (
          <NavLink href="/admin/map" icon={MapIcon}>{t("geoMap")}</NavLink>
        )}
        {role === "admin" && (
          <NavLink href="/admin/anti-corruption" icon={ShieldAlert}>Anti-Corruption</NavLink>
        )}
        {role === "admin" && (
          <NavLink href="/admin/user-guide" icon={BookOpen}>User Guide</NavLink>
        )}

        {role === "citizen" && (
          <NavLink href="/create-report" icon={FileText}>{t("createReport")}</NavLink>
        )}
        
        {role === "contractor" && (
          <NavLink href="/contracts" icon={Briefcase}>{t("findContracts")}</NavLink>
        )}
        
        {role === "admin" && (
          <NavLink href="/transparency" icon={BarChart2}>Transparency Analytics</NavLink>
        )}
        <NavLink href="/public-ledger" icon={ShieldCheck}>{t("publicLedger")}</NavLink>
      </nav>

      <div className="p-4 border-t space-y-3">
        <div className="px-2 pb-1">
          <p className="font-medium truncate text-sm">{userData?.user?.email}</p>
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{role || t("noRole")}</p>
        </div>

        <LanguageSelector />

        <ThemeToggle />

        <Button variant="outline" className="w-full justify-start gap-2" onClick={async () => {
          await logout();
          window.location.href = "/";
        }}>
          <LogOut className="w-4 h-4" />
          {t("logOut")}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-72 bg-card/95 border-r fixed inset-y-0 z-10">
        {navContent}
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-card border-b z-20 flex items-center justify-between px-4">
        <div className="font-serif font-bold text-xl flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center bg-primary text-primary-foreground"><ShieldCheck className="w-4 h-4" /></span>
          CivicAudit
        </div>
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64">
            {navContent}
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Content */}
      <main className="flex-1 md:ml-72 pt-16 md:pt-0 p-4 md:p-10">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
