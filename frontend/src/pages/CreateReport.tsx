import { useForm } from "react-hook-form";
import { useCreateReport, useGenerateAiReport } from "@/hooks/use-reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useState, useRef } from "react";
import { Sparkles, Loader2, ArrowLeft, Languages, ImagePlus, X, Camera } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COMPLAINT_TYPES } from "@shared/constants/report";
import { useLanguage } from "@/contexts/LanguageContext";

// Compress an image file to max 900px wide/tall and 75% JPEG quality
async function compressImage(file: File): Promise<{ data: string; mimeType: "image/jpeg" }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const MAX = 900;
      let { width, height } = img;
      if (width > MAX || height > MAX) {
        const ratio = Math.min(MAX / width, MAX / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d")!.drawImage(img, 0, 0, width, height);
      const data = canvas.toDataURL("image/jpeg", 0.75).split(",")[1];
      URL.revokeObjectURL(url);
      resolve({ data, mimeType: "image/jpeg" });
    };
    img.onerror = reject;
    img.src = url;
  });
}

const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function CreateReport() {
  const [, setLocation] = useLocation();
  const { t } = useLanguage();
  const { mutate: createReport, isPending: isCreating } = useCreateReport();
  const { mutate: generateAi, isPending: isGenerating } = useGenerateAiReport();

  const { register, handleSubmit, setValue, watch } = useForm({
    defaultValues: {
      area: "",
      complaintType: COMPLAINT_TYPES[0],
      description: "",
      estimatedImpact: "",
      fundMisuseEstimate: ""
    }
  });

  const [aiPrompt, setAiPrompt] = useState("");
  const [images, setImages] = useState<{ data: string; mimeType: "image/jpeg"; preview: string }[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onAiAssist = () => {
    if (!aiPrompt.trim()) return;
    generateAi({ chatContext: aiPrompt }, {
      onSuccess: (data: any) => {
        setValue("area", data.area);
        setValue("complaintType", data.complaintType);
        setValue("description", data.description);
        setValue("estimatedImpact", data.estimatedImpact);
        if (data.fundMisuseEstimate) setValue("fundMisuseEstimate", data.fundMisuseEstimate);
      }
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setImageError(null);
    const invalid = files.find(file => !ACCEPTED_IMAGE_TYPES.includes(file.type));
    if (invalid) {
      setImageError("Please upload JPEG, PNG, or WebP images only.");
      e.target.value = "";
      return;
    }
    const oversized = files.find(file => file.size > MAX_IMAGE_BYTES);
    if (oversized) {
      setImageError("Each image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    const remaining = MAX_IMAGES - images.length;
    const toProcess = files.slice(0, remaining);
    if (files.length > remaining) setImageError(`Only ${MAX_IMAGES} images can be attached to one report.`);

    setIsCompressing(true);
    try {
      const processed = await Promise.all(
        toProcess.map(async (file) => {
          const { data, mimeType } = await compressImage(file);
          return { data, mimeType, preview: `data:image/jpeg;base64,${data}` };
        })
      );
      setImages(prev => [...prev, ...processed]);
    } finally {
      setIsCompressing(false);
      e.target.value = "";
    }
  };

  const removeImage = (idx: number) => {
    setImages(prev => prev.filter((_, i) => i !== idx));
  };

  const onSubmit = (data: any) => {
    const reportData: any = {
      area: String(data.area || "").trim(),
      complaintType: String(data.complaintType || "").trim(),
      description: String(data.description || "").trim(),
      estimatedImpact: String(data.estimatedImpact || "").trim(),
      fundMisuseEstimate: data.fundMisuseEstimate ? String(data.fundMisuseEstimate).trim() : null,
    };

    if (!reportData.area || !reportData.complaintType || !reportData.description || !reportData.estimatedImpact) {
      return;
    }

    if (images.length > 0) {
      reportData.images = images.map(img => ({ data: img.data, mimeType: img.mimeType }));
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
        <h1 className="text-3xl font-serif font-bold text-foreground">{t("newCivicReport")}</h1>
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
                  <><Loader2 className="w-5 h-5 animate-spin mr-2" />{t("analyzing")}</>
                ) : (
                  <><Sparkles className="w-5 h-5 mr-2" />{t("generateReport")}</>
                )}
              </Button>
            </CardContent>
          </Card>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-muted px-2 text-muted-foreground">{t("thenReviewBelow")}</span>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="manual" />
      </Tabs>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-card p-8 rounded-xl border shadow-sm mt-6">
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
            <input type="hidden" {...register("complaintType", { required: true })} />
            <Select
              value={watch("complaintType")}
              onValueChange={(value) => setValue("complaintType", value as any, { shouldValidate: true })}
            >
              <SelectTrigger data-testid="input-complaint-type">
                <SelectValue placeholder="Select report type" />
              </SelectTrigger>
              <SelectContent>
                {COMPLAINT_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* ── Site Photos ── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-muted-foreground" />
              Site Photos
              <span className="text-xs font-normal text-muted-foreground ml-1">(optional — up to {MAX_IMAGES})</span>
            </Label>
            {images.length > 0 && (
              <span className="text-xs text-muted-foreground">{images.length} / {MAX_IMAGES}</span>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {images.map((img, i) => (
                <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden border group">
                  <img
                    src={img.preview}
                    alt={`site-photo-${i + 1}`}
                    className="w-full h-full object-cover"
                    data-testid={`img-preview-${i}`}
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg"
                    data-testid={`button-remove-image-${i}`}
                    aria-label="Remove image"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>
              ))}

              {images.length < MAX_IMAGES && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isCompressing}
                  className="w-20 h-20 rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center gap-1 hover:border-primary/50 hover:bg-primary/5 transition-colors text-muted-foreground hover:text-primary"
                  data-testid="button-add-more-photos"
                >
                  {isCompressing ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <ImagePlus className="w-5 h-5" />
                      <span className="text-xs">Add</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {imageError && (
            <p className="text-xs font-medium text-destructive" data-testid="text-image-error">{imageError}</p>
          )}

          {/* Empty state upload area */}
          {images.length === 0 && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isCompressing}
              className="w-full flex flex-col items-center gap-2 px-4 py-6 rounded-xl border-2 border-dashed border-muted-foreground/25 text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-colors"
              data-testid="button-upload-photos"
            >
              {isCompressing ? (
                <>
                  <Loader2 className="w-7 h-7 animate-spin" />
                  <span className="text-sm">Processing images…</span>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <Camera className="w-7 h-7" />
                    <ImagePlus className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-medium">Upload site photos</span>
                  <span className="text-xs opacity-75">JPEG, PNG or WebP · up to {MAX_IMAGES} images · auto-compressed</span>
                </>
              )}
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={handleFileChange}
            data-testid="input-photo-upload"
          />
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label>{t("descriptionLabel")}</Label>
          <Textarea
            {...register("description", { required: true })}
            placeholder="Detailed description of the issue... (any language supported)"
            className="min-h-[100px]"
            data-testid="input-description"
          />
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
            placeholder="e.g. ₹5000 wasted"
            data-testid="input-fund-misuse"
          />
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isCreating || isCompressing}
          data-testid="button-submit-report"
        >
          {isCreating ? t("submittingToBlockchain") : t("submitReport")}
        </Button>
      </form>
    </div>
  );
}
