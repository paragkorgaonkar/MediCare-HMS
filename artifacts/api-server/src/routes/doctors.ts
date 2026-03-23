import { Router, type IRouter } from "express";
import { db, doctorsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/doctors", requireAuth, async (req, res) => {
  const doctors = await db
    .select({
      id: doctorsTable.id,
      userId: doctorsTable.userId,
      name: usersTable.name,
      email: usersTable.email,
      phone: usersTable.phone,
      specialization: doctorsTable.specialization,
      qualification: doctorsTable.qualification,
      experience: doctorsTable.experience,
      availableDays: doctorsTable.availableDays,
      availableHours: doctorsTable.availableHours,
      consultationFee: doctorsTable.consultationFee,
      createdAt: doctorsTable.createdAt,
    })
    .from(doctorsTable)
    .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id));

  res.json(doctors);
});

router.get("/doctors/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"]!);
  if (isNaN(id)) {
    res.status(400).json({ error: "Bad Request", message: "Invalid doctor ID" });
    return;
  }

  const [doctor] = await db
    .select({
      id: doctorsTable.id,
      userId: doctorsTable.userId,
      name: usersTable.name,
      email: usersTable.email,
      phone: usersTable.phone,
      specialization: doctorsTable.specialization,
      qualification: doctorsTable.qualification,
      experience: doctorsTable.experience,
      availableDays: doctorsTable.availableDays,
      availableHours: doctorsTable.availableHours,
      consultationFee: doctorsTable.consultationFee,
      createdAt: doctorsTable.createdAt,
    })
    .from(doctorsTable)
    .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
    .where(eq(doctorsTable.id, id))
    .limit(1);

  if (!doctor) {
    res.status(404).json({ error: "Not Found", message: "Doctor not found" });
    return;
  }

  res.json(doctor);
});

export default router;
