import { ReactNode, useState, useEffect } from "react";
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
  PanelLeftClose,
  PanelLeftOpen,
  Globe,
  Sun,
  Moon,
  User,
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLanguage } from "@/contexts/LanguageContext";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTheme } from "@/contexts/ThemeContext";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { logout } = useAuth();
  const { data: userData } = useCurrentUser();
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("civic-sidebar-collapsed") === "true";
    }
    return false;
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("civic-sidebar-collapsed", String(next));
      return next;
    });
  };

  const role = userData?.profile?.role;

  const NavLink = ({
    href,
    icon: Icon,
    children,
    label,
    collapsed = false,
  }: {
    href: string;
    icon: any;
    children: ReactNode;
    label?: string;
    collapsed?: boolean;
  }) => {
    const isActive = location === href;
    const itemLabel = label || (typeof children === "string" ? children : "");

    return (
      <Link
        href={href}
        title={collapsed ? itemLabel : undefined}
        className={`
          flex items-center gap-3 py-2.5 rounded-md transition-all font-medium text-sm
          ${collapsed ? "justify-center px-0 w-12 mx-auto" : "px-4"}
          ${
            isActive
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/15 font-semibold"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }
        `}
        onClick={() => setIsOpen(false)}
      >
        <Icon className="w-5 h-5 shrink-0" />
        {!collapsed && <span className="truncate">{children}</span>}
      </Link>
    );
  };

  const renderNavContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className={`py-5 border-b border-border transition-all ${collapsed ? "px-2" : "px-5"}`}>
        <div className="flex items-center justify-between gap-2">
          <div className={`flex items-center gap-3 ${collapsed ? "justify-center w-full" : ""}`}>
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-lg shadow-primary/15">
              <ShieldCheck className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <h1 className="text-xl font-serif font-bold tracking-tight text-foreground truncate">CivicAudit</h1>
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground truncate">
                  Nagpur civic intelligence
                </p>
              </div>
            )}
          </div>

          {!collapsed && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0 hidden md:flex"
              onClick={toggleCollapse}
              title="Minimize Side Panel"
              data-testid="button-sidebar-collapse"
            >
              <PanelLeftClose className="w-4 h-4" />
            </Button>
          )}
        </div>

        {collapsed && (
          <div className="mt-3 flex justify-center hidden md:flex">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              onClick={toggleCollapse}
              title="Expand Side Panel"
              data-testid="button-sidebar-expand"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </Button>
          </div>
        )}

        {!collapsed && (
          <div className="mt-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            <Radio className="h-3 w-3 text-accent animate-pulse" /> Network online · 24 wards
          </div>
        )}
      </div>

      {/* Navigation items */}
      <nav aria-label="Main navigation" className="flex-1 px-2 py-4 space-y-1.5 overflow-y-auto">
        <NavLink href="/" icon={LayoutDashboard} collapsed={collapsed} label={t("dashboard")}>
          {t("dashboard")}
        </NavLink>

        {role === "admin" && (
          <NavLink href="/admin/map" icon={MapIcon} collapsed={collapsed} label={t("geoMap")}>
            {t("geoMap")}
          </NavLink>
        )}
        {role === "admin" && (
          <NavLink href="/admin/anti-corruption" icon={ShieldAlert} collapsed={collapsed} label="Anti-Corruption">
            Anti-Corruption
          </NavLink>
        )}
        {role === "admin" && (
          <NavLink href="/admin/user-guide" icon={BookOpen} collapsed={collapsed} label="User Guide">
            User Guide
          </NavLink>
        )}

        {role === "citizen" && (
          <NavLink href="/create-report" icon={FileText} collapsed={collapsed} label={t("createReport")}>
            {t("createReport")}
          </NavLink>
        )}

        {role === "contractor" && (
          <NavLink href="/contracts" icon={Briefcase} collapsed={collapsed} label={t("findContracts")}>
            {t("findContracts")}
          </NavLink>
        )}

        {role === "admin" && (
          <NavLink href="/transparency" icon={BarChart2} collapsed={collapsed} label="Transparency Analytics">
            Transparency Analytics
          </NavLink>
        )}
        <NavLink href="/public-ledger" icon={ShieldCheck} collapsed={collapsed} label={t("publicLedger")}>
          {t("publicLedger")}
        </NavLink>
      </nav>

      {/* Footer / Profile & Preferences */}
      <div className={`p-3 border-t border-border space-y-2.5 ${collapsed ? "flex flex-col items-center" : ""}`}>
        {!collapsed ? (
          <>
            <div className="px-2 pb-1">
              <p className="font-medium truncate text-sm text-foreground">{userData?.user?.email}</p>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{role || t("noRole")}</p>
            </div>

            <LanguageSelector />

            <ThemeToggle />

            <Button
              variant="outline"
              className="w-full justify-start gap-2 text-sm text-muted-foreground hover:text-foreground"
              onClick={async () => {
                await logout();
                window.location.href = "/";
              }}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {t("logOut")}
            </Button>
          </>
        ) : (
          <>
            <div
              className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs"
              title={userData?.user?.email || "User Profile"}
            >
              <User className="w-5 h-5" />
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="h-10 w-10 text-muted-foreground hover:text-foreground"
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={async () => {
                await logout();
                window.location.href = "/";
              }}
              className="h-10 w-10 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              title={t("logOut")}
            >
              <LogOut className="w-5 h-5" />
            </Button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block fixed inset-y-0 z-10 bg-card/95 border-r border-border transition-all duration-300 ease-in-out ${
          isCollapsed ? "w-20" : "w-72"
        }`}
      >
        {renderNavContent(isCollapsed)}
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-card border-b border-border z-20 flex items-center justify-between px-4">
        <div className="font-serif font-bold text-xl flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center bg-primary text-primary-foreground rounded-lg">
            <ShieldCheck className="w-4 h-4" />
          </span>
          CivicAudit
        </div>
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72">
            {renderNavContent(false)}
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Content Area */}
      <main
        className={`flex-1 transition-all duration-300 ease-in-out pt-16 md:pt-0 p-4 md:p-10 ${
          isCollapsed ? "md:ml-20" : "md:ml-72"
        }`}
      >
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
