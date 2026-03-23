import { Router, type IRouter } from "express";
import { db, patientsTable, usersTable } from "@workspace/db";
import { eq, ilike, or } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";

const router: IRouter = Router();

router.get("/patients", requireAuth, requireRole("staff", "admin"), async (req, res) => {
  const search = req.query["search"] as string | undefined;

  const patients = await db
    .select({
      id: patientsTable.id,
      userId: patientsTable.userId,
      name: usersTable.name,
      email: usersTable.email,
      phone: usersTable.phone,
      dateOfBirth: patientsTable.dateOfBirth,
      gender: patientsTable.gender,
      bloodType: patientsTable.bloodType,
      address: patientsTable.address,
      emergencyContact: patientsTable.emergencyContact,
      allergies: patientsTable.allergies,
      createdAt: patientsTable.createdAt,
    })
    .from(patientsTable)
    .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
    .where(
      search
        ? or(
            ilike(usersTable.name, `%${search}%`),
            ilike(usersTable.email, `%${search}%`)
          )
        : undefined
    );

  res.json(patients);
});

router.get("/patients/me", requireAuth, async (req, res) => {
  const userId = req.user!.userId;

  const [patient] = await db
    .select({
      id: patientsTable.id,
      userId: patientsTable.userId,
      name: usersTable.name,
      email: usersTable.email,
      phone: usersTable.phone,
      dateOfBirth: patientsTable.dateOfBirth,
      gender: patientsTable.gender,
      bloodType: patientsTable.bloodType,
      address: patientsTable.address,
      emergencyContact: patientsTable.emergencyContact,
      allergies: patientsTable.allergies,
      createdAt: patientsTable.createdAt,
    })
    .from(patientsTable)
    .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
    .where(eq(patientsTable.userId, userId))
    .limit(1);

  if (!patient) {
    res.status(404).json({ error: "Not Found", message: "Patient record not found" });
    return;
  }

  res.json(patient);
});

router.get("/patients/:id", requireAuth, requireRole("staff", "admin"), async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  if (isNaN(id)) {
    res.status(400).json({ error: "Bad Request", message: "Invalid patient ID" });
    return;
  }

  const [patient] = await db
    .select({
      id: patientsTable.id,
      userId: patientsTable.userId,
      name: usersTable.name,
      email: usersTable.email,
      phone: usersTable.phone,
      dateOfBirth: patientsTable.dateOfBirth,
      gender: patientsTable.gender,
      bloodType: patientsTable.bloodType,
      address: patientsTable.address,
      emergencyContact: patientsTable.emergencyContact,
      allergies: patientsTable.allergies,
      createdAt: patientsTable.createdAt,
    })
    .from(patientsTable)
    .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
    .where(eq(patientsTable.id, id))
    .limit(1);

  if (!patient) {
    res.status(404).json({ error: "Not Found", message: "Patient not found" });
    return;
  }

  res.json(patient);
});

router.post("/patients", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { dateOfBirth, gender, bloodType, address, emergencyContact, allergies } = req.body;

  const [existing] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.userId, userId))
    .limit(1);

  if (existing) {
    const [updated] = await db
      .update(patientsTable)
      .set({ dateOfBirth, gender, bloodType, address, emergencyContact, allergies })
      .where(eq(patientsTable.userId, userId))
      .returning();

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);

    res.json({
      ...updated,
      name: user?.name,
      email: user?.email,
      phone: user?.phone,
    });
    return;
  }

  const [patient] = await db
    .insert(patientsTable)
    .values({ userId, dateOfBirth, gender, bloodType, address, emergencyContact, allergies })
    .returning();

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);

  res.status(201).json({
    ...patient,
    name: user?.name,
    email: user?.email,
    phone: user?.phone,
  });
});

export default router;
