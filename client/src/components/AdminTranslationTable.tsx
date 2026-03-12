import { Report } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Languages, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import { format } from "date-fns";

const LANG_NAMES: Record<string, string> = {
  hi: "Hindi", mr: "Marathi", bn: "Bengali", ta: "Tamil", te: "Telugu",
  gu: "Gujarati", kn: "Kannada", ml: "Malayalam", pa: "Punjabi", or: "Odia",
  as: "Assamese", ur: "Urdu", ne: "Nepali", sa: "Sanskrit", sd: "Sindhi",
  ks: "Kashmiri", mai: "Maithili", doi: "Dogri", kok: "Konkani",
  mni: "Manipuri", sat: "Santali", bo: "Bodo",
};

function langLabel(code: string | null): string {
  if (!code || code === "en") return "English";
  return LANG_NAMES[code] ?? code.toUpperCase();
}

function textHasNonLatin(text: string): boolean {
  for (const char of text) {
    const cp = char.codePointAt(0) ?? 0;
    if (cp > 0x024F) return true;
  }
  return false;
}

type RowStatus = "translated" | "english" | "misdetected" | "pending";

function getRowStatus(report: Report): RowStatus {
  const original = report.descriptionOriginal || report.description;
  const hasNonLatin = textHasNonLatin(original);

  if (report.languageCode && report.languageCode !== "en" && report.descriptionTranslated) {
    return "translated";
  }
  if (report.languageCode === "en" && hasNonLatin) {
    return "misdetected";
  }
  if (!report.languageCode && hasNonLatin) {
    return "pending";
  }
  return "english";
}

const STATUS_CONFIG: Record<RowStatus, {
  label: string;
  icon: typeof CheckCircle2;
  className: string;
}> = {
  translated: {
    label: "Translated",
    icon: CheckCircle2,
    className: "bg-green-50 text-green-700 border-green-200",
  },
  english: {
    label: "English",
    icon: CheckCircle2,
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  misdetected: {
    label: "Re-detect Needed",
    icon: AlertCircle,
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  pending: {
    label: "Pending",
    icon: Clock,
    className: "bg-gray-50 text-gray-600 border-gray-200",
  },
};

export function AdminTranslationTable({ reports }: { reports: Report[] }) {
  const nonEnglishReports = reports.filter(r => {
    const original = r.descriptionOriginal || r.description;
    return textHasNonLatin(original) || (r.languageCode && r.languageCode !== "en");
  });

  if (nonEnglishReports.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        <Languages className="w-8 h-8 mx-auto mb-2 opacity-30" />
        No non-English complaints found.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full text-sm" data-testid="admin-translation-table">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200 text-left">
            <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-[80px]">ID</th>
            <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-[90px]">Date</th>
            <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-[100px]">
              <div className="flex items-center gap-1">
                <Languages className="w-3.5 h-3.5" />
                Detected Language
              </div>
            </th>
            <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Original Complaint
            </th>
            <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              English Translation
            </th>
            <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-[130px]">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {nonEnglishReports.map(report => {
            const status = getRowStatus(report);
            const { label, icon: Icon, className } = STATUS_CONFIG[status];
            const originalText = report.descriptionOriginal || report.description;
            const translatedText = report.descriptionTranslated || (status === "english" ? originalText : null);

            return (
              <tr
                key={report.id}
                className="hover:bg-gray-50/50 transition-colors align-top"
                data-testid={`translation-row-${report.id}`}
              >
                <td className="px-4 py-3">
                  <span className="font-mono text-xs text-muted-foreground">#{report.id}</span>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                  {format(new Date(report.timestamp), "MMM d, yyyy")}
                </td>
                <td className="px-4 py-3">
                  {report.languageCode && report.languageCode !== "en" ? (
                    <Badge
                      variant="outline"
                      className="text-[10px] font-bold border-primary/20 bg-primary/5 text-primary whitespace-nowrap"
                      data-testid={`lang-badge-${report.id}`}
                    >
                      {langLabel(report.languageCode)} ({report.languageCode.toUpperCase()})
                    </Badge>
                  ) : status === "misdetected" ? (
                    <Badge variant="outline" className="text-[10px] font-bold border-amber-300 bg-amber-50 text-amber-700 whitespace-nowrap">
                      Non-English (undetected)
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] font-bold border-blue-200 bg-blue-50 text-blue-700">
                      English
                    </Badge>
                  )}
                </td>
                <td className="px-4 py-3 max-w-[280px]">
                  <p
                    className="text-foreground/80 text-xs leading-relaxed line-clamp-3"
                    style={{ unicodeBidi: "plaintext" }}
                    data-testid={`original-text-${report.id}`}
                  >
                    {originalText}
                  </p>
                </td>
                <td className="px-4 py-3 max-w-[280px]">
                  {translatedText ? (
                    <p
                      className="text-foreground/80 text-xs leading-relaxed line-clamp-3"
                      data-testid={`translated-text-${report.id}`}
                    >
                      {translatedText}
                    </p>
                  ) : (
                    <p className="text-muted-foreground text-xs italic">
                      {status === "misdetected"
                        ? "Click \"Detect & Translate\" on the report card"
                        : "Click \"View Translation\" on the report card"}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Badge variant="outline" className={`text-[10px] font-bold flex items-center gap-1 w-fit ${className}`}>
                    <Icon className="w-3 h-3" />
                    {label}
                  </Badge>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
