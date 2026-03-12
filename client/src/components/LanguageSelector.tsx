import { Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useLanguage } from "@/contexts/LanguageContext";
import { INDIAN_LANGUAGES } from "@/lib/translations";
import { ScrollArea } from "@/components/ui/scroll-area";

export function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start gap-2 text-sm"
        >
          <Globe className="w-4 h-4 shrink-0" />
          <span className="truncate">{language.nativeName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="end" className="w-52 p-0">
        <div className="px-3 py-2 text-xs font-semibold text-muted-foreground border-b">
          {t("language")}
        </div>
        <ScrollArea className="h-72">
          <div className="p-1">
            {INDIAN_LANGUAGES.map((lang) => (
              <DropdownMenuItem
                key={lang.code}
                onClick={() => setLanguage(lang)}
                className={`flex justify-between gap-2 cursor-pointer ${
                  language.code === lang.code ? "bg-primary/10 text-primary font-medium" : ""
                }`}
              >
                <span>{lang.nativeName}</span>
                <span className="text-xs text-muted-foreground">{lang.name}</span>
              </DropdownMenuItem>
            ))}
          </div>
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
