import { db } from "./db";
import { userProfiles, reports } from "@shared/schema";
import { users } from "@shared/models/auth";
import { eq } from "drizzle-orm";
import crypto from "crypto";

export async function seedDatabase() {
  console.log("Seeding database...");

  // -------------------------------
  // 1️⃣ Create Demo Users
  // -------------------------------

  const demoUsers = [
    { email: "citizen@test.com", firstName: "Demo", lastName: "Citizen", role: "citizen" },
    { email: "contractor@test.com", firstName: "Demo", lastName: "Contractor", role: "contractor" },
    { email: "admin@test.com", firstName: "Demo", lastName: "Admin", role: "admin" }
  ];

  const createdUsers = [];

  for (const u of demoUsers) {
    let [existingUser] = await db.select().from(users).where(eq(users.email, u.email));

    if (!existingUser) {
      console.log(`Creating user ${u.email}...`);
      const [newUserId] = await db.insert(users).values({
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
      }).returning({ id: users.id });

      [existingUser] = await db.select().from(users).where(eq(users.id, newUserId.id));
    }

    let [existingProfile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, existingUser.id!));

    if (!existingProfile) {
      console.log(`Creating profile for ${u.email} as ${u.role}...`);
      await db.insert(userProfiles).values({
        userId: existingUser.id!,
        role: u.role
      });
    }

    createdUsers.push(existingUser);
  }

  // -------------------------------
  // 2️⃣ Clean Existing Reports
  // -------------------------------

  const [existingReports] = await db.select().from(reports).limit(1);

  if (existingReports) {
    console.log("Cleaning existing reports for fresh seed...");
    await db.delete(reports);
  }

  console.log("Creating demo reports...");

  const citizen = createdUsers[0];
  const contractor = createdUsers[1];

  // -------------------------------
  // 3️⃣ Demo Reports with GEO Data
  // -------------------------------

  const demoReports = [
    {
      userId: citizen.id!,
      area: "Ward 12 – Shastri Nagar",
      complaintType: "Broken Road / Potholes",
      description: "Severe potholes near Shastri Nagar Bus Stop.",
      estimatedImpact: "High – Risk of road accidents",
      fundMisuseEstimate: "Approx. ₹8,00,000",
      severityScore: 9,
      status: "Report Sent",
      latitude: 28.6692,
      longitude: 77.4538
    },
    {
      userId: citizen.id!,
      area: "Mumbai Ward 7",
      complaintType: "broken road",
      description: "Large pothole near Goregaon.",
      estimatedImpact: "High",
      severityScore: 4,
      status: "Report Sent",
      latitude: 19.0760,
      longitude: 72.8777
    },
    {
      userId: citizen.id!,
      area: "Delhi North",
      complaintType: "water leakage",
      description: "Pipeline burst near Rohini Sector 15.",
      estimatedImpact: "High",
      severityScore: 50,
      status: "Admin Verified",
      latitude: 28.7041,
      longitude: 77.1025
    },
    {
      userId: citizen.id!,
      area: "Bangalore East",
      complaintType: "garbage",
      description: "Unauthorized dumping in Bellandur.",
      estimatedImpact: "High",
      severityScore: 60,
      status: "Budget Allocated",
      budget: 250000,
      duration: "4 weeks",
      requiredSkills: "Waste Management",
      latitude: 12.9716,
      longitude: 77.5946
    },
    {
      userId: citizen.id!,
      area: "Hyderabad Central",
      complaintType: "street light",
      description: "Non-functional lights in Banjara Hills.",
      estimatedImpact: "Medium",
      severityScore: 35,
      status: "Contractor Selected",
      contractorId: contractor.id!,
      budget: 45000,
      duration: "1 week",
      requiredSkills: "Electrical Maintenance",
      latitude: 17.3850,
      longitude: 78.4867
    },
    {
      userId: citizen.id!,
      area: "Chennai South",
      complaintType: "sewage overflow",
      description: "Drainage blockage in Adyar.",
      estimatedImpact: "High",
      severityScore: 70,
      status: "Work Started",
      contractorId: contractor.id!,
      budget: 120000,
      duration: "2 weeks",
      requiredSkills: "Sanitation",
      latitude: 13.0827,
      longitude: 80.2707
    },
    {
      userId: citizen.id!,
      area: "Kolkata West",
      complaintType: "broken bench",
      description: "Damaged seating in Victoria Memorial.",
      estimatedImpact: "Low",
      severityScore: 15,
      status: "Work Completed",
      contractorId: contractor.id!,
      budget: 15000,
      duration: "3 days",
      requiredSkills: "Carpentry",
      latitude: 22.5726,
      longitude: 88.3639
    },
    {
      userId: citizen.id!,
      area: "Pune Metro",
      complaintType: "graffiti",
      description: "Graffiti on Shaniwar Wada walls.",
      estimatedImpact: "Medium",
      severityScore: 25,
      status: "Feedback Submitted",
      contractorId: contractor.id!,
      budget: 8000,
      duration: "2 days",
      requiredSkills: "Restoration",
      latitude: 18.5204,
      longitude: 73.8567
    }
  ];

  // -------------------------------
  // 4️⃣ Blockchain Hashing Logic
  // -------------------------------

  let lastHash = "0";

  for (const r of demoReports) {
    const dataString = `${r.area}${r.complaintType}${r.description}${r.estimatedImpact}${r.severityScore}${lastHash}`;
    const currentHash = crypto
      .createHash("sha256")
      .update(dataString)
      .digest("hex");

    await db.insert(reports).values({
      ...r,
      latitude: r.latitude.toString(),
      longitude: r.longitude.toString(),
      previousHash: lastHash,
      currentHash
    });

    lastHash = currentHash;
  }

  console.log("Database seeding completed.");
}