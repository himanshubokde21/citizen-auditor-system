import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      data-testid="button-theme-toggle"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="
        relative w-full flex items-center gap-3 px-4 py-2 rounded-md
        text-muted-foreground hover:bg-muted hover:text-foreground
        transition-colors font-medium group
      "
    >
      <div className="relative w-5 h-5 flex items-center justify-center">
        <Sun
          className={`
            absolute w-5 h-5 transition-all duration-300
            ${isDark ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"}
          `}
        />
        <Moon
          className={`
            absolute w-5 h-5 transition-all duration-300
            ${isDark ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"}
          `}
        />
      </div>

      <span className="flex-1 text-left">
        {isDark ? "Light Mode" : "Dark Mode"}
      </span>

      <div
        className={`
          relative w-10 h-5 rounded-full transition-colors duration-300 flex-shrink-0
          ${isDark ? "bg-primary" : "bg-border"}
        `}
      >
        <div
          className={`
            absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm
            transition-transform duration-300
            ${isDark ? "translate-x-5" : "translate-x-0.5"}
          `}
        />
      </div>
    </button>
  );
}
