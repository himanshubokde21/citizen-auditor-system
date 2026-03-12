import { useReports, useBlockchainVerification } from "@/hooks/use-reports";
import { BlockchainVisualizer } from "@/components/BlockchainVisualizer";
import { Loader2, ShieldCheck, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/LanguageContext";

const statusColors: Record<string, string> = {
  "Report Sent": "bg-pink-100 text-pink-800",
  "Received": "bg-blue-100 text-blue-800",
  "Admin Verified": "bg-purple-100 text-purple-800",
  "Budget Allocated": "bg-red-100 text-red-800",
  "Contractor Selected": "bg-amber-100 text-amber-800",
  "Work Started": "bg-teal-100 text-teal-800",
  "Work Completed": "bg-fuchsia-100 text-fuchsia-800",
  "Feedback Submitted": "bg-blue-100 text-blue-800",
};

export default function PublicLedger() {
  const { t } = useLanguage();
  const { data: reports, isLoading } = useReports();
  const { data: verification, refetch, isFetching: isVerifying } = useBlockchainVerification();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif font-bold text-gray-900">{t("publicTransparencyLedger")}</h1>
          <p className="text-muted-foreground mt-1">{t("immutableRecord")}</p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => refetch()} 
          disabled={isVerifying}
          className="gap-2"
        >
          {isVerifying ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-green-600" />
          )}
          {isVerifying ? t("verifying") : t("verifyIntegrity")}
        </Button>
      </div>

      {verification && (
        <div className={`p-4 rounded-lg border flex items-center gap-3 ${
          verification.isValid 
            ? "bg-green-50 border-green-200 text-green-800" 
            : "bg-red-50 border-red-200 text-red-800"
        }`}>
          {verification.isValid ? (
            <ShieldCheck className="w-5 h-5" />
          ) : (
            <AlertTriangle className="w-5 h-5" />
          )}
          <div>
            <p className="font-semibold">
              {verification.isValid ? t("blockchainVerified") : t("tamperingDetected")}
            </p>
            {!verification.isValid && (
              <p className="text-sm mt-1">
                {t("invalidBlocksAt")} {verification.invalidBlocks.join(", ")}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="bg-gray-50/50 p-6 rounded-xl border">
        <BlockchainVisualizer reports={reports || []} />
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-serif font-bold mb-4">{t("rawLedgerData")}</h2>
        <div className="bg-white border rounded-lg overflow-hidden shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="p-4 font-medium text-muted-foreground uppercase tracking-wider text-[10px]">{t("blockId")}</th>
                <th className="p-4 font-medium text-muted-foreground uppercase tracking-wider text-[10px]">{t("timestampLabel")}</th>
                <th className="p-4 font-medium text-muted-foreground uppercase tracking-wider text-[10px]">{t("typeLabel")}</th>
                <th className="p-4 font-medium text-muted-foreground uppercase tracking-wider text-[10px]">{t("areaLabel")}</th>
                <th className="p-4 font-medium text-muted-foreground uppercase tracking-wider text-[10px]">{t("status")}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {reports?.map((report) => (
                <tr key={report.id} className="hover:bg-primary/5 transition-colors group">
                  <td className="p-4 font-mono text-primary font-bold">#{report.id}</td>
                  <td className="p-4 text-muted-foreground whitespace-nowrap">
                    {format(new Date(report.timestamp), 'MMM d, HH:mm')}
                  </td>
                  <td className="p-4">
                    <span className="font-bold text-foreground group-hover:text-primary transition-colors">{report.complaintType}</span>
                  </td>
                  <td className="p-4 text-foreground/70">{report.area}</td>
                  <td className="p-4">
                    <Badge variant="outline" className={`${statusColors[report.status] || "bg-gray-100"} border-none shadow-sm`}>
                      {report.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
