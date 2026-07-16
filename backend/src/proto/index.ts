import protobuf from "protobufjs";
import type {
  VisionAnalysisResult,
  ComponentExtractionResult,
  PricingBreakdown,
} from "../types/cost-estimation.types";

// ─── Build the schema programmatically (no .proto file needed at runtime) ─────

const root = new protobuf.Root();

// VisionDimensions
const VisionDimensions = new protobuf.Type("VisionDimensions")
  .add(new protobuf.Field("length_cm", 1, "float"))
  .add(new protobuf.Field("width_cm",  2, "float"))
  .add(new protobuf.Field("depth_cm",  3, "float"))
  .add(new protobuf.Field("area_sqm",  4, "float"));

// VisionResult
const VisionResult = new protobuf.Type("VisionResult")
  .add(new protobuf.Field("issue_type",      1, "string"))
  .add(new protobuf.Field("severity",        2, "string"))
  .add(new protobuf.Field("dimensions",      3, "VisionDimensions"))
  .add(new protobuf.Field("water_leakage",   4, "bool"))
  .add(new protobuf.Field("road_material",   5, "string"))
  .add(new protobuf.Field("visible_damage",  6, "string", "repeated"))
  .add(new protobuf.Field("confidence",      7, "float"))
  .add(new protobuf.Field("raw_description", 8, "string"))
  .add(new protobuf.Field("skipped",         9, "bool"))
  .add(new protobuf.Field("skip_reason",    10, "string"));

// RepairComponent (shared by Component and Pricing messages)
const RepairComponent = new protobuf.Type("RepairComponent")
  .add(new protobuf.Field("name",       1, "string"))
  .add(new protobuf.Field("quantity",   2, "float"))
  .add(new protobuf.Field("unit",       3, "string"))
  .add(new protobuf.Field("unit_cost",  4, "float"))
  .add(new protobuf.Field("total_cost", 5, "float"))
  .add(new protobuf.Field("category",   6, "string"));

// ComponentResult
const ComponentResult = new protobuf.Type("ComponentResult")
  .add(new protobuf.Field("components",    1, "RepairComponent", "repeated"))
  .add(new protobuf.Field("confidence",    2, "float"))
  .add(new protobuf.Field("issue_summary", 3, "string"));

// PricingResult
const PricingResult = new protobuf.Type("PricingResult")
  .add(new protobuf.Field("material_cost",      1, "float"))
  .add(new protobuf.Field("labor_cost",         2, "float"))
  .add(new protobuf.Field("equipment_cost",     3, "float"))
  .add(new protobuf.Field("transport_cost",     4, "float"))
  .add(new protobuf.Field("overhead_cost",      5, "float"))
  .add(new protobuf.Field("total",              6, "float"))
  .add(new protobuf.Field("regional_multiplier",7, "float"))
  .add(new protobuf.Field("components",         8, "RepairComponent", "repeated"))
  .add(new protobuf.Field("assumptions",        9, "string"));

// PipelineEnvelope — wraps any stage output with metadata
const PipelineEnvelope = new protobuf.Type("PipelineEnvelope")
  .add(new protobuf.Field("report_id",    1, "int32"))
  .add(new protobuf.Field("stage",        2, "string"))   // "vision" | "components" | "pricing"
  .add(new protobuf.Field("payload_json", 3, "bytes"))    // protobuf-encoded stage payload
  .add(new protobuf.Field("timestamp_ms", 4, "int64"))
  .add(new protobuf.Field("ok",           5, "bool"));

root.add(VisionDimensions);
root.add(VisionResult);
root.add(RepairComponent);
root.add(ComponentResult);
root.add(PricingResult);
root.add(PipelineEnvelope);

// ─── Typed encode / decode helpers ───────────────────────────────────────────

function encode(typeName: string, data: Record<string, unknown>): Buffer {
  const Type = root.lookupType(typeName);
  const err = Type.verify(data);
  if (err) throw new Error(`[proto] ${typeName} schema violation: ${err}`);
  return Buffer.from(Type.encode(Type.fromObject(data)).finish());
}

function decode<T>(typeName: string, buf: Buffer): T {
  const Type = root.lookupType(typeName);
  return Type.toObject(Type.decode(buf), { defaults: true }) as T;
}

// ─── Public API: encode/decode each pipeline stage ───────────────────────────

export const proto = {
  encodeVision(result: VisionAnalysisResult & { skipped?: boolean; skip_reason?: string }): Buffer {
    return encode("VisionResult", {
      issue_type:      result.issue_type      ?? "",
      severity:        result.severity        ?? "medium",
      dimensions: {
        length_cm: result.dimensions?.length_cm ?? 0,
        width_cm:  result.dimensions?.width_cm  ?? 0,
        depth_cm:  result.dimensions?.depth_cm  ?? 0,
        area_sqm:  result.dimensions?.area_sqm  ?? 0,
      },
      water_leakage:   result.water_leakage   ?? false,
      road_material:   result.road_material   ?? "unknown",
      visible_damage:  result.visible_damage  ?? [],
      confidence:      result.confidence      ?? 0,
      raw_description: result.raw_description ?? "",
      skipped:         (result as any).skipped     ?? false,
      skip_reason:     (result as any).skip_reason ?? "",
    });
  },

  decodeVision(buf: Buffer): VisionAnalysisResult {
    return decode<VisionAnalysisResult>("VisionResult", buf);
  },

  encodeComponents(result: ComponentExtractionResult): Buffer {
    return encode("ComponentResult", {
      components:    result.components.map(c => ({
        name:       c.name,
        quantity:   c.quantity,
        unit:       c.unit,
        unit_cost:  c.unit_cost  ?? 0,
        total_cost: c.total_cost ?? 0,
        category:   c.category,
      })),
      confidence:    result.confidence,
      issue_summary: result.issue_summary,
    });
  },

  decodeComponents(buf: Buffer): ComponentExtractionResult {
    return decode<ComponentExtractionResult>("ComponentResult", buf);
  },

  encodePricing(result: PricingBreakdown): Buffer {
    return encode("PricingResult", {
      material_cost:       result.material_cost,
      labor_cost:          result.labor_cost,
      equipment_cost:      result.equipment_cost,
      transport_cost:      result.transport_cost,
      overhead_cost:       result.overhead_cost,
      total:               result.total,
      regional_multiplier: result.regional_multiplier,
      components: result.components.map(c => ({
        name:       c.name,
        quantity:   c.quantity,
        unit:       c.unit,
        unit_cost:  c.unit_cost  ?? 0,
        total_cost: c.total_cost ?? 0,
        category:   c.category,
      })),
      assumptions: result.assumptions,
    });
  },

  decodePricing(buf: Buffer): PricingBreakdown {
    return decode<PricingBreakdown>("PricingResult", buf);
  },
};
