import { useForm } from "react-hook-form";
import { useCreateReport, useGenerateAiReport, useTranslateText } from "@/hooks/use-reports";
import type { TextTranslationResult } from "@/hooks/use-reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useRef } from "react";
import { Sparkles, Loader2, ArrowLeft, Languages, AlertCircle, CheckCircle2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLanguage } from "@/contexts/LanguageContext";

export default function CreateReport() {
  const [, setLocation] = useLocation();
  const { t } = useLanguage();
  const { mutate: createReport, isPending: isCreating } = useCreateReport();
  const { mutate: generateAi, isPending: isGenerating } = useGenerateAiReport();
  const { mutate: translateText, isPending: isTranslating } = useTranslateText();

  const { register, handleSubmit, setValue, watch } = useForm({
    defaultValues: {
      area: "",
      complaintType: "",
      description: "",
      estimatedImpact: "",
      fundMisuseEstimate: ""
    }
  });

  const [aiPrompt, setAiPrompt] = useState("");
  const [translationPreview, setTranslationPreview] = useState<TextTranslationResult | null>(null);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const descriptionValue = watch("description");

  const onAiAssist = () => {
    if (!aiPrompt.trim()) return;
    generateAi({ chatContext: aiPrompt }, {
      onSuccess: (data) => {
        setValue("area", data.area);
        setValue("complaintType", data.complaintType);
        setValue("description", data.description);
        setValue("estimatedImpact", data.estimatedImpact);
        if (data.fundMisuseEstimate) setValue("fundMisuseEstimate", data.fundMisuseEstimate);
        setTranslationPreview(null);
        setTranslationError(null);
      }
    });
  };

  const handlePreviewTranslation = () => {
    const text = descriptionValue.trim();
    if (!text) return;
    setTranslationError(null);
    setTranslationPreview(null);
    translateText(text, {
      onSuccess: (data) => setTranslationPreview(data),
      onError: () => setTranslationError("Translation failed. Your original complaint will be stored and translated later."),
    });
  };

  const onSubmit = (data: any) => {
    const reportData = {
      area: String(data.area || "").trim(),
      complaintType: String(data.complaintType || "").trim(),
      description: String(data.description || "").trim(),
      estimatedImpact: String(data.estimatedImpact || "").trim(),
      fundMisuseEstimate: data.fundMisuseEstimate ? String(data.fundMisuseEstimate).trim() : null
    };

    if (!reportData.area || !reportData.complaintType || !reportData.description || !reportData.estimatedImpact) {
      return;
    }

    createReport(reportData, {
      onSuccess: () => setLocation("/")
    });
  };

  return (
    <div className="max-w-2xl mx-auto py-6">
      <Link href="/">
        <Button variant="ghost" className="mb-4 pl-0 gap-2 hover:bg-transparent hover:text-primary">
          <ArrowLeft className="w-4 h-4" /> {t("backToDashboard")}
        </Button>
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-gray-900">{t("newCivicReport")}</h1>
        <p className="text-muted-foreground mt-2">{t("reportPageSubtitle")}</p>
        <div className="mt-3 flex items-center gap-2 text-xs text-primary/80 bg-primary/5 border border-primary/15 rounded-lg px-3 py-2 w-fit">
          <Languages className="w-3.5 h-3.5 shrink-0" />
          Submit in any language — auto-translated to English for officials
        </div>
      </div>

      <Tabs defaultValue="ai" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8">
          <TabsTrigger value="ai" className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> {t("aiAssistant")}
          </TabsTrigger>
          <TabsTrigger value="manual">{t("manualEntry")}</TabsTrigger>
        </TabsList>

        <TabsContent value="ai" className="space-y-6">
          <Card className="border-primary/20 shadow-md">
            <CardContent className="pt-6">
              <Label className="text-lg font-medium mb-2 block">{t("tellUsWhatHappened")}</Label>
              <Textarea
                placeholder="E.g., There is a huge pothole on Main Street near the school. It's causing traffic jams and looks dangerous for kids."
                className="min-h-[150px] text-base mb-4"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                data-testid="input-ai-prompt"
              />
              <Button 
                onClick={onAiAssist} 
                disabled={isGenerating || !aiPrompt.trim()} 
                className="w-full h-12 text-lg bg-gradient-to-r from-primary to-primary/90"
                data-testid="button-generate-ai"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    {t("analyzing")}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 mr-2" />
                    {t("generateReport")}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
          
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-gray-50 px-2 text-muted-foreground">{t("thenReviewBelow")}</span>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="manual">
        </TabsContent>
      </Tabs>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-white p-8 rounded-xl border shadow-sm mt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label>{t("areaWard")}</Label>
            <Input
              {...register("area", { required: true })}
              placeholder="e.g. North Ward"
              data-testid="input-area"
            />
          </div>
          <div className="space-y-2">
            <Label>{t("complaintTypeLabel")}</Label>
            <Input
              {...register("complaintType", { required: true })}
              placeholder="e.g. Broken Road"
              data-testid="input-complaint-type"
            />
          </div>
        </div>

        {/* Description with translation preview */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>{t("descriptionLabel")}</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/5"
              onClick={handlePreviewTranslation}
              disabled={isTranslating || !descriptionValue.trim()}
              data-testid="button-preview-translation"
            >
              {isTranslating ? (
                <><Loader2 className="w-3 h-3 animate-spin" /> Detecting language...</>
              ) : (
                <><Languages className="w-3 h-3" /> Preview Translation</>
              )}
            </Button>
          </div>
          <Textarea 
            {...register("description", { required: true })} 
            placeholder="Detailed description of the issue... (any language supported)"
            className="min-h-[100px]"
            data-testid="input-description"
            onChange={(e) => {
              register("description").onChange(e);
              setTranslationPreview(null);
              setTranslationError(null);
            }}
          />

          {/* Translation Preview Panel */}
          {(translationPreview || translationError) && (
            <div className="rounded-lg border overflow-hidden mt-1" data-testid="translation-preview-panel">
              {translationError ? (
                <div className="bg-yellow-50 border-yellow-200 p-3 flex items-start gap-2 text-sm text-yellow-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{translationError}</span>
                </div>
              ) : translationPreview?.alreadyEnglish ? (
                <div className="bg-green-50 p-3 flex items-center gap-2 text-sm text-green-800">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Text is already in English — no translation needed.</span>
                </div>
              ) : translationPreview ? (
                <>
                  <div className="bg-primary/5 border-b border-primary/10 px-3 py-2 flex items-center gap-2 flex-wrap">
                    <Languages className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs font-bold text-primary uppercase tracking-wide">Translation Preview</span>
                    <Badge variant="outline" className="text-xs text-primary border-primary/30 bg-primary/5">
                      {translationPreview.languageName} ({translationPreview.language.toUpperCase()}) → English
                    </Badge>
                    {translationPreview.translationStatus === "pending" && (
                      <Badge variant="outline" className="text-xs text-yellow-700 border-yellow-300 bg-yellow-50">
                        pending
                      </Badge>
                    )}
                  </div>
                  <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x">
                    <div className="p-3 bg-gray-50">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                        Original ({translationPreview.languageName})
                      </p>
                      <p className="text-sm text-foreground/80 leading-relaxed" style={{ unicodeBidi: "plaintext" }}>
                        {translationPreview.originalText}
                      </p>
                    </div>
                    <div className="p-3 bg-white">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-primary mb-1.5 flex items-center gap-1">
                        <Languages className="w-3 h-3" /> English Translation
                      </p>
                      <p className="text-sm text-foreground leading-relaxed">
                        {translationPreview.translatedText}
                      </p>
                    </div>
                  </div>
                  <div className="bg-primary/5 border-t border-primary/10 px-3 py-2 text-[11px] text-primary/70 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3" />
                    Both versions will be saved automatically when you submit.
                  </div>
                </>
              ) : null}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label>{t("estimatedImpactLabel")}</Label>
          <Input
            {...register("estimatedImpact", { required: true })}
            placeholder="High traffic area, safety risk"
            data-testid="input-estimated-impact"
          />
        </div>

        <div className="space-y-2">
          <Label>{t("potentialFundMisuse")} ({t("optional")})</Label>
          <Input
            {...register("fundMisuseEstimate")}
            placeholder="e.g. $5000 wasted"
            data-testid="input-fund-misuse"
          />
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={isCreating} data-testid="button-submit-report">
          {isCreating ? t("submittingToBlockchain") : t("submitReport")}
        </Button>
      </form>
    </div>
  );
}
