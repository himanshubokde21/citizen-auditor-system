import { db } from "./database";
import { materials } from "@shared/models/materials";
import { eq } from "drizzle-orm";

type MaterialSeed = {
  name: string;
  price: string;
  unit: string;
  category: string;
};

const MATERIAL_CATALOGUE: MaterialSeed[] = [
  { name: "Bituminous Macadam",               price: "85.00",   unit: "kg",     category: "road_material" },
  { name: "Dense Bituminous Macadam",         price: "95.00",   unit: "kg",     category: "road_material" },
  { name: "Granular Sub-Base",                price: "45.00",   unit: "kg",     category: "road_material" },
  { name: "Wet Mix Macadam",                  price: "55.00",   unit: "kg",     category: "road_material" },
  { name: "Prime Coat",                       price: "120.00",  unit: "litre",  category: "road_material" },
  { name: "CI/DI Pipe 100mm",                 price: "1750.00", unit: "unit",   category: "water_supply" },
  { name: "Pipe Fittings and Clamps",         price: "450.00",  unit: "unit",   category: "water_supply" },
  { name: "RCC Sewer Pipe 150mm",             price: "2100.00", unit: "unit",   category: "sanitation" },
  { name: "Manhole Cover",                    price: "3800.00", unit: "unit",   category: "sanitation" },
  { name: "Industrial Garbage Bags",          price: "18.00",   unit: "unit",   category: "sanitation" },
  { name: "Disinfectant Spray",               price: "140.00",  unit: "litre",  category: "sanitation" },
  { name: "LED Street Light Fitting 40W",     price: "3200.00", unit: "unit",   category: "electrical" },
  { name: "Electrical Cable 4mm",             price: "95.00",   unit: "metre",  category: "electrical" },
  { name: "MCB / Fuse Box",                   price: "850.00",  unit: "unit",   category: "electrical" },
  { name: "Anti-Graffiti Cleaning Chemical",  price: "260.00",  unit: "litre",  category: "heritage" },
  { name: "Timber Bench Slat",                price: "650.00",  unit: "unit",   category: "parks" },
];

export async function seedRepairMaterials(): Promise<void> {
  console.log("Seeding reusable materials catalogue...");

  for (const item of MATERIAL_CATALOGUE) {
    const [existing] = await db.select().from(materials).where(eq(materials.name, item.name)).limit(1);
    if (existing) continue;
    await db.insert(materials).values(item);
  }
}
