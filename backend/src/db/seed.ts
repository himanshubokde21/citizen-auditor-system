import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "./database";
import { addresses } from "@shared/models/address";
import { admins, citizens, contractors, users, type Admin, type Contractor, type User, type citizen as Citizen } from "@shared/models/auth";
import { bids } from "@shared/models/bids";
import { estimatedCost } from "@shared/models/estimated-cost";
import { feedbacks } from "@shared/models/feedback";
import { inflations } from "@shared/models/inflation";
import { repairMaterials, materials } from "@shared/models/materials";
import { reportFlags } from "@shared/models/report-flags";
import { reports, type Report } from "@shared/models/reports";
import { transparencyProjects } from "@shared/models/transparency-projects";
import { sha256 } from "../utils/hash.util";
import { hashPassword } from "../auth/auth.service";
import { defaultDevUsers } from "../auth/dev-users";
import { seedRepairMaterials } from "./seed-materials";

type AddressSeed = {
  city: string;
  state: string;
  postalCode: number;
  line: string;
};

type SeedUserBundle = {
  citizenUser: User;
  contractorUser: User;
  adminUser: User;
  citizen?: Citizen;
  admin?: Admin;
  contractor?: Contractor;
};

const addressSeeds = {
  citizen: { city: "Ghaziabad", state: "Uttar Pradesh", postalCode: 201002, line: "Ward 12, Shastri Nagar" },
  admin: { city: "New Delhi", state: "Delhi", postalCode: 110001, line: "Municipal Head Office" },
  contractor: { city: "Mumbai", state: "Maharashtra", postalCode: 400063, line: "Goregaon Contractor Office" },
} satisfies Record<string, AddressSeed>;

async function ensureAddress(seed: AddressSeed): Promise<string> {
  const [existing] = await db.select().from(addresses).where(eq(addresses.line, seed.line)).limit(1);
  if (existing) return existing.id;
  const [created] = await db.insert(addresses).values(seed).returning({ id: addresses.id });
  return created.id;
}

async function ensureUser(email: string, password: string, role: User["role"], preferredId?: string): Promise<User> {
  const passwordHash = await hashPassword(password);
  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing) {
    const [updated] = await db.update(users).set({ password: passwordHash, role }).where(eq(users.id, existing.id)).returning();
    return updated;
  }
  const values = preferredId ? { id: preferredId, email, password: passwordHash, role } : { email, password: passwordHash, role };
  const [created] = await db.insert(users).values(values).returning();
  return created;
}

async function ensureCitizen(user: User, addressId: string): Promise<Citizen> {
  const [existing] = await db.select().from(citizens).where(eq(citizens.userId, user.id)).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(citizens).values({ userId: user.id, addressId, firstName: "Demo", lastName: "Citizen" }).returning();
  return created;
}

async function ensureAdmin(user: User, officeLocationId: string): Promise<Admin> {
  const [existing] = await db.select().from(admins).where(eq(admins.userId, user.id)).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(admins).values({
    userId: user.id,
    officeLocationId,
    employeeId: "ADM-001",
    governmentId: "GOV-ADM-001",
    department: "PUBLIC WORKS",
    approvedBy: "system",
    varificationStatus: "Verified",
  }).returning();
  return created;
}

async function ensureContractor(user: User, officeLocationId: string, verifiedBy: string): Promise<Contractor> {
  const [existing] = await db.select().from(contractors).where(eq(contractors.userId, user.id)).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(contractors).values({
    userId: user.id,
    officeLocationId,
    verifiedBy,
    contractorName: "Demo Civic Works Pvt Ltd",
    licenseNumber: "LIC-DEMO-001",
    licenseDocument: "demo-license.pdf",
    gstNumber: "27AAECD0000A1Z5",
    governmentRegistrationNumber: "PWD/CONTRACTOR/001",
    varificationStatus: "Verified",
  }).returning();
  return created;
}

async function seedUsers(): Promise<SeedUserBundle> {
  const citizenAddressId = await ensureAddress(addressSeeds.citizen);
  const adminAddressId = await ensureAddress(addressSeeds.admin);
  const contractorAddressId = await ensureAddress(addressSeeds.contractor);

  const citizenUserSeed = defaultDevUsers.find(user => user.role === "citizen")!;
  const adminUserSeed = defaultDevUsers.find(user => user.role === "admin")!;
  const contractorUserSeed = defaultDevUsers.find(user => user.role === "contractor")!;

  const citizenUser = await ensureUser(citizenUserSeed.email, citizenUserSeed.password, citizenUserSeed.role, citizenUserSeed.id);
  const adminUser = await ensureUser(adminUserSeed.email, adminUserSeed.password, adminUserSeed.role, adminUserSeed.id);
  const contractorUser = await ensureUser(contractorUserSeed.email, contractorUserSeed.password, contractorUserSeed.role, contractorUserSeed.id);

  const citizenProfile = await ensureCitizen(citizenUser, citizenAddressId);
  const adminProfile = await ensureAdmin(adminUser, adminAddressId);
  const contractorProfile = await ensureContractor(contractorUser, contractorAddressId, adminProfile.id);

  return { citizenUser, contractorUser, adminUser, citizen: citizenProfile, admin: adminProfile, contractor: contractorProfile };
}

async function seedReports(citizenId: string, adminId: string, contractorId: string): Promise<Report[]> {
  await db.delete(reportFlags);
  await db.delete(feedbacks);
  await db.delete(inflations);
  await db.delete(estimatedCost);
  await db.delete(repairMaterials);
  await db.delete(bids);
  await db.delete(reports);

  const demoReports: Array<typeof reports.$inferInsert> = [
    { citizenId, adminId, area: "Ward 12 – Shastri Nagar", complaintType: "Broken Road", description: "Severe potholes near Shastri Nagar Bus Stop.", estimatedImpact: "High – Risk of road accidents", severityScore: 9, status: "report Send", latitude: "28.669200", longitude: "77.453800" },
    { citizenId, adminId, area: "Mumbai Ward 7", complaintType: "pothole", description: "Large pothole near Goregaon.", estimatedImpact: "High", severityScore: 4, status: "report Received", latitude: "19.076000", longitude: "72.877700" },
    { citizenId, adminId, area: "Delhi North", complaintType: "Water Leakage", description: "Pipeline burst near Rohini Sector 15.", estimatedImpact: "High", severityScore: 50, status: "report varified", latitude: "28.704100", longitude: "77.102500" },
    { citizenId, adminId, area: "Bangalore East", complaintType: "garbage", description: "Unauthorized dumping in Bellandur.", estimatedImpact: "High", severityScore: 60, status: "Budget Allocated", latitude: "12.971600", longitude: "77.594600", budget: 250000, duration: "4 weeks" },
    { citizenId, adminId, contractorId, area: "Hyderabad Central", complaintType: "Street Light", description: "Non-functional lights in Banjara Hills.", estimatedImpact: "Medium", severityScore: 35, status: "Contractor Selected", latitude: "17.385000", longitude: "78.486700", budget: 45000, duration: "1 week" },
    { citizenId, adminId, contractorId, area: "Chennai South", complaintType: "Sewage", description: "Drainage blockage in Adyar.", estimatedImpact: "High", severityScore: 70, status: "work started", latitude: "13.082700", longitude: "80.270700", budget: 120000, duration: "2 weeks" },
    { citizenId, adminId, contractorId, area: "Kolkata West", complaintType: "broken bench", description: "Damaged seating in Victoria Memorial.", estimatedImpact: "Low", severityScore: 15, status: "work done", latitude: "22.572600", longitude: "88.363900", budget: 15000, duration: "3 days" },
    { citizenId, adminId, contractorId, area: "Pune Metro", complaintType: "graffiti", description: "Graffiti on Shaniwar Wada walls.", estimatedImpact: "Medium", severityScore: 25, status: "feedback", latitude: "18.520400", longitude: "73.856700", budget: 8000, duration: "2 days" },
  ];

  const createdReports: Report[] = [];
  let lastHash = "0";

  for (const report of demoReports) {
    const dataString = `${report.area}${report.complaintType}${report.description}${report.estimatedImpact}${report.severityScore}${lastHash}`;
    const currentHash = sha256(dataString);
    const [created] = await db.insert(reports).values({ ...report, previousHash: lastHash, currentHash }).returning();
    createdReports.push(created as any);
    lastHash = currentHash;
  }

  return createdReports;
}

async function seedCostAndProcurementData(createdReports: Report[], citizenId: string, contractorUserId: string): Promise<void> {
  const materialRows = await db.select().from(materials).limit(4);
  const reportWithBudget = createdReports.find(report => report.status === "Budget Allocated");
  const completedReport = createdReports.find(report => report.status === "work done");
  const feedbackReport = createdReports.find(report => report.status === "feedback");

  for (const report of createdReports.slice(2)) {
    await db.insert(estimatedCost).values({
      reportId: report.id,
      materialCost: "50000.00",
      labourCost: "25000.00",
      equipmentCost: "15000.00",
      transportCost: "5000.00",
      miscellaneousCost: "2500.00",
      estimatedCost: String(report.budget ?? 97500),
      confidence: 87,
      modelVersion: "seed-v1",
    });
  }

  if (reportWithBudget) {
    await db.insert(bids).values({
      reportId: reportWithBudget.id,
      contractorId: contractorUserId,
      bidAmount: reportWithBudget.budget ?? 250000,
      completionTime: reportWithBudget.duration ?? "4 weeks",
      statement: "Demo bid seeded for available contract workflow.",
      status: "pending",
    });
  }

  if (completedReport) {
    await db.insert(inflations).values({ reportId: completedReport.id, inflationPercentage: "-3.33", inflationStatus: "normal" });
  }

  if (feedbackReport) {
    await db.insert(feedbacks).values({ reportId: feedbackReport.id, citizenId, resolutionRating: 4, content: "Work completed satisfactorily.", adminRating: 4 });
  }

  if (materialRows.length > 0 && completedReport) {
    for (const material of materialRows) {
      const quantity = 2;
      const unitPrice = material.price;
      await db.insert(repairMaterials).values({
        reportId: completedReport.id,
        materialId: material.id,
        unitPrice,
        quantity,
        totalCost: String(Number(unitPrice) * quantity),
      });
    }
  }
}

async function seedTransparencyProjects(adminId: string, contractorId: string): Promise<void> {
  await db.delete(transparencyProjects);

  const demoProjects: Array<typeof transparencyProjects.$inferInsert> = [
    { id: randomUUID(), projectName: "Shastri Nagar Road Repair", department: "PUBLIC WORKS", contractorId, adminId, estimatedBudget: "800000.00", finalCost: "1040000.00", startDate: "2024-01-15", expectedCompletionDate: "2024-03-15", actualCompletionDate: "2024-04-20" },
    { id: randomUUID(), projectName: "Rohini Pipeline Burst Repair", department: "WATER SUPPLY", contractorId, adminId, estimatedBudget: "500000.00", finalCost: "750000.00", startDate: "2024-03-01", expectedCompletionDate: "2024-04-01", actualCompletionDate: "2024-05-15" },
    { id: randomUUID(), projectName: "Bellandur Waste Management", department: "SANITATION", contractorId, adminId, estimatedBudget: "250000.00", finalCost: "255000.00", startDate: "2024-04-10", expectedCompletionDate: "2024-05-08", actualCompletionDate: "2024-05-10" },
    { id: randomUUID(), projectName: "Banjara Hills Street Light Upgrade", department: "ELECTRICAL", contractorId, adminId, estimatedBudget: "45000.00", finalCost: "47000.00", startDate: "2024-05-01", expectedCompletionDate: "2024-05-08", actualCompletionDate: "2024-05-07" },
    { id: randomUUID(), projectName: "Victoria Memorial Bench Repair", department: "PARK & RECREATION", contractorId, adminId, estimatedBudget: "15000.00", finalCost: "14500.00", startDate: "2024-07-01", expectedCompletionDate: "2024-07-04", actualCompletionDate: "2024-07-03" },
    { id: randomUUID(), projectName: "Shaniwar Wada Graffiti Removal", department: "HERITAGE CONSERVATION", contractorId, adminId, estimatedBudget: "8000.00", finalCost: "9200.00", startDate: "2024-08-05", expectedCompletionDate: "2024-08-07", actualCompletionDate: "2024-08-09" },
  ];

  for (const project of demoProjects) await db.insert(transparencyProjects).values(project);
}

export async function seedDatabase(): Promise<void> {
  console.log("Seeding database...");

  await seedRepairMaterials();
  const { contractorUser, citizen, admin, contractor } = await seedUsers();

  if (!citizen || !admin || !contractor) {
    throw new Error("Failed to prepare seed profiles");
  }

  const createdReports = await seedReports(citizen.id, admin.id, contractor.id);
  await seedCostAndProcurementData(createdReports, citizen.id, contractorUser.id);
  await seedTransparencyProjects(admin.id, contractor.id);

  console.log("Database seeding completed.");
}
