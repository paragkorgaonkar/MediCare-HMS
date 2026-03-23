import { Router, type IRouter } from "express";
import { db, doctorsTable, usersTable, appointmentsTable, patientsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";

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
  const id = parseInt(String(req.params["id"]));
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

router.get("/doctors/:id/schedule", requireAuth, requireRole("staff", "admin"), async (req, res) => {
  const id = parseInt(String(req.params["id"]));
  if (isNaN(id)) {
    res.status(400).json({ error: "Bad Request", message: "Invalid doctor ID" });
    return;
  }

  const { date } = req.query as Record<string, string>;

  const [doctor] = await db
    .select({ id: doctorsTable.id, name: usersTable.name })
    .from(doctorsTable)
    .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
    .where(eq(doctorsTable.id, id))
    .limit(1);

  if (!doctor) {
    res.status(404).json({ error: "Not Found", message: "Doctor not found" });
    return;
  }

  const baseSelect = {
    id: appointmentsTable.id,
    patientId: appointmentsTable.patientId,
    appointmentDate: appointmentsTable.appointmentDate,
    appointmentTime: appointmentsTable.appointmentTime,
    status: appointmentsTable.status,
    reason: appointmentsTable.reason,
  };

  const whereClause = date
    ? and(eq(appointmentsTable.doctorId, id), eq(appointmentsTable.appointmentDate, date))
    : eq(appointmentsTable.doctorId, id);

  const appointments = await db
    .select(baseSelect)
    .from(appointmentsTable)
    .where(whereClause);

  const enriched = await Promise.all(
    appointments.map(async (appt) => {
      const [patient] = await db
        .select({ name: usersTable.name })
        .from(patientsTable)
        .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
        .where(eq(patientsTable.id, appt.patientId))
        .limit(1);

      return {
        ...appt,
        patientName: patient?.name ?? "",
      };
    })
  );

  res.json({
    doctorId: id,
    doctorName: doctor.name,
    appointments: enriched,
  });
});

export default router;
