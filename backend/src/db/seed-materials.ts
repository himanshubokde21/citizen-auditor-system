import { db } from "./index";
import { repairMaterials } from "@shared/schema";
import { eq } from "drizzle-orm";

type Row = { complaintType: string; severity: string; name: string; quantity: number; unit: string; category: string };

// ─── Material Catalogue ───────────────────────────────────────────────────────
// Each complaint type has 4 severity bands × a set of materials.
// Quantities are realistic Indian municipal market standards.

const CATALOGUE: Row[] = [

  // ── POTHOLE ─────────────────────────────────────────────────────────────────
  ...["low","medium","high","critical"].flatMap(sev => {
    const m = sev === "low" ? 1 : sev === "medium" ? 2 : sev === "high" ? 4 : 8;
    return [
      { complaintType: "pothole", severity: sev, name: "Bituminous Macadam (BM)",  quantity: 200 * m, unit: "kg",    category: "material" },
      { complaintType: "pothole", severity: sev, name: "Dense Bituminous Macadam", quantity: 150 * m, unit: "kg",    category: "material" },
      { complaintType: "pothole", severity: sev, name: "Prime Coat (MC-30)",        quantity: 10 * m,  unit: "litre", category: "material" },
      { complaintType: "pothole", severity: sev, name: "Road Roller (3-tonne)",     quantity: 4 * m,   unit: "hours", category: "equipment" },
      { complaintType: "pothole", severity: sev, name: "Skilled Labour",            quantity: 8 * m,   unit: "hours", category: "labor" },
      { complaintType: "pothole", severity: sev, name: "Unskilled Labour",          quantity: 12 * m,  unit: "hours", category: "labor" },
      { complaintType: "pothole", severity: sev, name: "Material Transport",        quantity: 1 * m,   unit: "trips", category: "transport" },
    ];
  }),

  // ── BROKEN ROAD ─────────────────────────────────────────────────────────────
  ...["low","medium","high","critical"].flatMap(sev => {
    const m = sev === "low" ? 1 : sev === "medium" ? 2 : sev === "high" ? 5 : 10;
    return [
      { complaintType: "broken_road", severity: sev, name: "Granular Sub-Base (GSB)",   quantity: 500 * m,  unit: "kg",    category: "material" },
      { complaintType: "broken_road", severity: sev, name: "Wet Mix Macadam",            quantity: 400 * m,  unit: "kg",    category: "material" },
      { complaintType: "broken_road", severity: sev, name: "Bituminous Concrete (BC)",   quantity: 300 * m,  unit: "kg",    category: "material" },
      { complaintType: "broken_road", severity: sev, name: "Tack Coat (SS-1)",           quantity: 15 * m,   unit: "litre", category: "material" },
      { complaintType: "broken_road", severity: sev, name: "Pneumatic Tyre Roller",      quantity: 6 * m,    unit: "hours", category: "equipment" },
      { complaintType: "broken_road", severity: sev, name: "Motor Grader",               quantity: 3 * m,    unit: "hours", category: "equipment" },
      { complaintType: "broken_road", severity: sev, name: "Skilled Road Worker",        quantity: 12 * m,   unit: "hours", category: "labor" },
      { complaintType: "broken_road", severity: sev, name: "Unskilled Labour",           quantity: 20 * m,   unit: "hours", category: "labor" },
      { complaintType: "broken_road", severity: sev, name: "Material Truck Transport",   quantity: 2 * m,    unit: "trips", category: "transport" },
    ];
  }),

  // ── CRACK ────────────────────────────────────────────────────────────────────
  ...["low","medium","high","critical"].flatMap(sev => {
    const m = sev === "low" ? 1 : sev === "medium" ? 2 : sev === "high" ? 3 : 5;
    return [
      { complaintType: "crack", severity: sev, name: "Bituminous Emulsion (CRS-1)", quantity: 50 * m,  unit: "litre", category: "material" },
      { complaintType: "crack", severity: sev, name: "Fine Aggregate (Sand)",        quantity: 100 * m, unit: "kg",    category: "material" },
      { complaintType: "crack", severity: sev, name: "Crack Filler Compound",        quantity: 20 * m,  unit: "kg",    category: "material" },
      { complaintType: "crack", severity: sev, name: "Plate Compactor",              quantity: 2 * m,   unit: "hours", category: "equipment" },
      { complaintType: "crack", severity: sev, name: "Skilled Mason",                quantity: 6 * m,   unit: "hours", category: "labor" },
      { complaintType: "crack", severity: sev, name: "Unskilled Labour",             quantity: 4 * m,   unit: "hours", category: "labor" },
      { complaintType: "crack", severity: sev, name: "Material Transport",           quantity: 1,       unit: "trips", category: "transport" },
    ];
  }),

  // ── WATER LEAKAGE ────────────────────────────────────────────────────────────
  ...["low","medium","high","critical"].flatMap(sev => {
    const m = sev === "low" ? 1 : sev === "medium" ? 2 : sev === "high" ? 3 : 5;
    return [
      { complaintType: "water_leakage", severity: sev, name: "CI/DI Pipe (100mm dia)",    quantity: 6 * m,   unit: "units", category: "material" },
      { complaintType: "water_leakage", severity: sev, name: "Pipe Fittings & Clamps",    quantity: 10 * m,  unit: "units", category: "material" },
      { complaintType: "water_leakage", severity: sev, name: "Cement Concrete M20",       quantity: 200 * m, unit: "kg",    category: "material" },
      { complaintType: "water_leakage", severity: sev, name: "Backfill Soil",             quantity: 300 * m, unit: "kg",    category: "material" },
      { complaintType: "water_leakage", severity: sev, name: "JCB Excavator",             quantity: 4 * m,   unit: "hours", category: "equipment" },
      { complaintType: "water_leakage", severity: sev, name: "Plumber (Licensed)",        quantity: 8 * m,   unit: "hours", category: "labor" },
      { complaintType: "water_leakage", severity: sev, name: "Unskilled Labour",          quantity: 12 * m,  unit: "hours", category: "labor" },
      { complaintType: "water_leakage", severity: sev, name: "Pipe Transport",            quantity: 1 * m,   unit: "trips", category: "transport" },
    ];
  }),

  // ── SEWAGE ───────────────────────────────────────────────────────────────────
  ...["low","medium","high","critical"].flatMap(sev => {
    const m = sev === "low" ? 1 : sev === "medium" ? 2 : sev === "high" ? 3 : 5;
    return [
      { complaintType: "sewage", severity: sev, name: "RCC Sewer Pipe (150mm)",     quantity: 6 * m,   unit: "units", category: "material" },
      { complaintType: "sewage", severity: sev, name: "Manhole Cover (CI)",         quantity: 1 * m,   unit: "units", category: "material" },
      { complaintType: "sewage", severity: sev, name: "Cement Concrete M15",        quantity: 150 * m, unit: "kg",    category: "material" },
      { complaintType: "sewage", severity: sev, name: "Desilting Chemical",         quantity: 20 * m,  unit: "litre", category: "material" },
      { complaintType: "sewage", severity: sev, name: "Sewer Jetting Machine",      quantity: 3 * m,   unit: "hours", category: "equipment" },
      { complaintType: "sewage", severity: sev, name: "Vacuum Tanker",              quantity: 2 * m,   unit: "hours", category: "equipment" },
      { complaintType: "sewage", severity: sev, name: "Sanitation Worker",          quantity: 8 * m,   unit: "hours", category: "labor" },
      { complaintType: "sewage", severity: sev, name: "Unskilled Labour",           quantity: 8 * m,   unit: "hours", category: "labor" },
      { complaintType: "sewage", severity: sev, name: "Waste Disposal Transport",   quantity: 2 * m,   unit: "trips", category: "transport" },
    ];
  }),

  // ── GARBAGE ──────────────────────────────────────────────────────────────────
  ...["low","medium","high","critical"].flatMap(sev => {
    const m = sev === "low" ? 1 : sev === "medium" ? 2 : sev === "high" ? 4 : 6;
    return [
      { complaintType: "garbage", severity: sev, name: "Industrial Garbage Bags",   quantity: 50 * m,  unit: "units", category: "material" },
      { complaintType: "garbage", severity: sev, name: "Disinfectant Spray",        quantity: 10 * m,  unit: "litre", category: "material" },
      { complaintType: "garbage", severity: sev, name: "Compactor Truck",           quantity: 2 * m,   unit: "hours", category: "equipment" },
      { complaintType: "garbage", severity: sev, name: "Garbage Dumper Tipper",     quantity: 3 * m,   unit: "hours", category: "equipment" },
      { complaintType: "garbage", severity: sev, name: "Sanitation Worker",         quantity: 12 * m,  unit: "hours", category: "labor" },
      { complaintType: "garbage", severity: sev, name: "Supervisor",                quantity: 2 * m,   unit: "hours", category: "labor" },
      { complaintType: "garbage", severity: sev, name: "Disposal Transport",        quantity: 2 * m,   unit: "trips", category: "transport" },
    ];
  }),

  // ── STREET LIGHT ─────────────────────────────────────────────────────────────
  ...["low","medium","high","critical"].flatMap(sev => {
    const m = sev === "low" ? 1 : sev === "medium" ? 2 : sev === "high" ? 5 : 10;
    return [
      { complaintType: "street_light", severity: sev, name: "LED Street Light Fitting (40W)",quantity: 1 * m,  unit: "units", category: "material" },
      { complaintType: "street_light", severity: sev, name: "Electrical Cable (4mm²)",        quantity: 20 * m, unit: "units", category: "material" },
      { complaintType: "street_light", severity: sev, name: "MCB / Fuse Box",                 quantity: 1 * m,  unit: "units", category: "material" },
      { complaintType: "street_light", severity: sev, name: "Conduit Pipe (PVC)",             quantity: 10 * m, unit: "units", category: "material" },
      { complaintType: "street_light", severity: sev, name: "Aerial Bucket Truck",            quantity: 2 * m,  unit: "hours", category: "equipment" },
      { complaintType: "street_light", severity: sev, name: "Licensed Electrician",           quantity: 6 * m,  unit: "hours", category: "labor" },
      { complaintType: "street_light", severity: sev, name: "Electrical Helper",              quantity: 4 * m,  unit: "hours", category: "labor" },
      { complaintType: "street_light", severity: sev, name: "Equipment Transport",            quantity: 1,      unit: "trips", category: "transport" },
    ];
  }),

  // ── BRIDGE DAMAGE ────────────────────────────────────────────────────────────
  ...["low","medium","high","critical"].flatMap(sev => {
    const m = sev === "low" ? 1 : sev === "medium" ? 3 : sev === "high" ? 6 : 12;
    return [
      { complaintType: "bridge_damage", severity: sev, name: "M30 Concrete Mix",          quantity: 500 * m, unit: "kg",    category: "material" },
      { complaintType: "bridge_damage", severity: sev, name: "Steel Reinforcement Bar",   quantity: 100 * m, unit: "kg",    category: "material" },
      { complaintType: "bridge_damage", severity: sev, name: "Formwork & Shuttering",     quantity: 20 * m,  unit: "units", category: "material" },
      { complaintType: "bridge_damage", severity: sev, name: "Waterproofing Compound",    quantity: 50 * m,  unit: "litre", category: "material" },
      { complaintType: "bridge_damage", severity: sev, name: "Crane (Mobile)",            quantity: 4 * m,   unit: "hours", category: "equipment" },
      { complaintType: "bridge_damage", severity: sev, name: "Concrete Mixer",            quantity: 6 * m,   unit: "hours", category: "equipment" },
      { complaintType: "bridge_damage", severity: sev, name: "Structural Engineer (Supervisor)", quantity: 8 * m, unit: "hours", category: "labor" },
      { complaintType: "bridge_damage", severity: sev, name: "Skilled Construction Worker", quantity: 24 * m, unit: "hours", category: "labor" },
      { complaintType: "bridge_damage", severity: sev, name: "Unskilled Labour",          quantity: 32 * m,  unit: "hours", category: "labor" },
      { complaintType: "bridge_damage", severity: sev, name: "Heavy Material Transport",  quantity: 3 * m,   unit: "trips", category: "transport" },
    ];
  }),

  // ── OTHER (fallback) ─────────────────────────────────────────────────────────
  ...["low","medium","high","critical"].flatMap(sev => {
    const m = sev === "low" ? 1 : sev === "medium" ? 2 : sev === "high" ? 3 : 5;
    return [
      { complaintType: "other", severity: sev, name: "General Construction Material", quantity: 200 * m, unit: "kg",    category: "material" },
      { complaintType: "other", severity: sev, name: "Miscellaneous Fittings",         quantity: 10 * m,  unit: "units", category: "material" },
      { complaintType: "other", severity: sev, name: "Skilled Worker",                 quantity: 8 * m,   unit: "hours", category: "labor" },
      { complaintType: "other", severity: sev, name: "Unskilled Labour",               quantity: 8 * m,   unit: "hours", category: "labor" },
      { complaintType: "other", severity: sev, name: "Equipment (General)",            quantity: 2 * m,   unit: "hours", category: "equipment" },
      { complaintType: "other", severity: sev, name: "Transport",                      quantity: 1,       unit: "trips", category: "transport" },
    ];
  }),
];

export async function seedRepairMaterials() {
  const existing = await db.select().from(repairMaterials).limit(1);
  if (existing.length > 0) {
    console.log("Repair materials already seeded — skipping");
    return;
  }
  console.log(`Seeding ${CATALOGUE.length} repair material records...`);
  await db.insert(repairMaterials).values(CATALOGUE);
  console.log("Repair materials seeded successfully");
}
