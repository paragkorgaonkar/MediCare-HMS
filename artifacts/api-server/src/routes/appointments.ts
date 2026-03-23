import { Router, type IRouter } from "express";
import { db, appointmentsTable, patientsTable, doctorsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

const patientUsers = usersTable.$inferSelect;
const doctorUsers = usersTable.$inferSelect;

router.get("/appointments", requireAuth, async (req, res) => {
  const { patientId, doctorId, status, date } = req.query as Record<string, string>;

  const patientAlias = db.$with("patient_users").as(
    db.select().from(usersTable)
  );

  const allAppointments = await db
    .select({
      id: appointmentsTable.id,
      patientId: appointmentsTable.patientId,
      doctorId: appointmentsTable.doctorId,
      appointmentDate: appointmentsTable.appointmentDate,
      appointmentTime: appointmentsTable.appointmentTime,
      status: appointmentsTable.status,
      reason: appointmentsTable.reason,
      notes: appointmentsTable.notes,
      createdAt: appointmentsTable.createdAt,
      doctorSpecialization: doctorsTable.specialization,
    })
    .from(appointmentsTable)
    .leftJoin(doctorsTable, eq(appointmentsTable.doctorId, doctorsTable.id));

  const filtered = allAppointments.filter((a) => {
    if (patientId && a.patientId !== parseInt(patientId)) return false;
    if (doctorId && a.doctorId !== parseInt(doctorId)) return false;
    if (status && a.status !== status) return false;
    if (date && a.appointmentDate !== date) return false;
    return true;
  });

  const enriched = await Promise.all(
    filtered.map(async (appt) => {
      const [patient] = await db
        .select({ name: usersTable.name })
        .from(patientsTable)
        .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
        .where(eq(patientsTable.id, appt.patientId))
        .limit(1);

      const [doctor] = await db
        .select({ name: usersTable.name })
        .from(doctorsTable)
        .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
        .where(eq(doctorsTable.id, appt.doctorId))
        .limit(1);

      return {
        ...appt,
        patientName: patient?.name ?? "",
        doctorName: doctor?.name ?? "",
      };
    })
  );

  res.json(enriched);
});

router.get("/appointments/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"]!);
  if (isNaN(id)) {
    res.status(400).json({ error: "Bad Request", message: "Invalid appointment ID" });
    return;
  }

  const [appt] = await db
    .select({
      id: appointmentsTable.id,
      patientId: appointmentsTable.patientId,
      doctorId: appointmentsTable.doctorId,
      appointmentDate: appointmentsTable.appointmentDate,
      appointmentTime: appointmentsTable.appointmentTime,
      status: appointmentsTable.status,
      reason: appointmentsTable.reason,
      notes: appointmentsTable.notes,
      createdAt: appointmentsTable.createdAt,
      doctorSpecialization: doctorsTable.specialization,
    })
    .from(appointmentsTable)
    .leftJoin(doctorsTable, eq(appointmentsTable.doctorId, doctorsTable.id))
    .where(eq(appointmentsTable.id, id))
    .limit(1);

  if (!appt) {
    res.status(404).json({ error: "Not Found", message: "Appointment not found" });
    return;
  }

  const [patient] = await db
    .select({ name: usersTable.name })
    .from(patientsTable)
    .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
    .where(eq(patientsTable.id, appt.patientId))
    .limit(1);

  const [doctor] = await db
    .select({ name: usersTable.name })
    .from(doctorsTable)
    .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
    .where(eq(doctorsTable.id, appt.doctorId))
    .limit(1);

  res.json({
    ...appt,
    patientName: patient?.name ?? "",
    doctorName: doctor?.name ?? "",
  });
});

router.post("/appointments", requireAuth, async (req, res) => {
  const { doctorId, patientId, appointmentDate, appointmentTime, reason } = req.body;

  if (!doctorId || !appointmentDate || !appointmentTime) {
    res.status(400).json({ error: "Bad Request", message: "doctorId, appointmentDate, and appointmentTime are required" });
    return;
  }

  let resolvedPatientId = patientId;

  if (!resolvedPatientId && req.user?.role === "patient") {
    const [patient] = await db
      .select({ id: patientsTable.id })
      .from(patientsTable)
      .where(eq(patientsTable.userId, req.user.userId))
      .limit(1);
    resolvedPatientId = patient?.id;
  }

  if (!resolvedPatientId) {
    res.status(400).json({ error: "Bad Request", message: "patientId is required" });
    return;
  }

  const [appt] = await db
    .insert(appointmentsTable)
    .values({
      patientId: resolvedPatientId,
      doctorId,
      appointmentDate,
      appointmentTime,
      reason,
      status: "pending",
    })
    .returning();

  const [patient] = await db
    .select({ name: usersTable.name })
    .from(patientsTable)
    .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
    .where(eq(patientsTable.id, appt.patientId))
    .limit(1);

  const [doctor] = await db
    .select({ name: usersTable.name, specialization: doctorsTable.specialization })
    .from(doctorsTable)
    .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
    .where(eq(doctorsTable.id, appt.doctorId))
    .limit(1);

  res.status(201).json({
    ...appt,
    patientName: patient?.name ?? "",
    doctorName: doctor?.name ?? "",
    doctorSpecialization: doctor?.specialization ?? "",
  });
});

router.patch("/appointments/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"]!);
  if (isNaN(id)) {
    res.status(400).json({ error: "Bad Request", message: "Invalid appointment ID" });
    return;
  }

  const { status, appointmentDate, appointmentTime, notes } = req.body;

  const [existing] = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.id, id))
    .limit(1);

  if (!existing) {
    res.status(404).json({ error: "Not Found", message: "Appointment not found" });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (status !== undefined) updates["status"] = status;
  if (appointmentDate !== undefined) updates["appointmentDate"] = appointmentDate;
  if (appointmentTime !== undefined) updates["appointmentTime"] = appointmentTime;
  if (notes !== undefined) updates["notes"] = notes;

  const [updated] = await db
    .update(appointmentsTable)
    .set(updates)
    .where(eq(appointmentsTable.id, id))
    .returning();

  const [patient] = await db
    .select({ name: usersTable.name })
    .from(patientsTable)
    .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
    .where(eq(patientsTable.id, updated.patientId))
    .limit(1);

  const [doctor] = await db
    .select({ name: usersTable.name, specialization: doctorsTable.specialization })
    .from(doctorsTable)
    .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
    .where(eq(doctorsTable.id, updated.doctorId))
    .limit(1);

  res.json({
    ...updated,
    patientName: patient?.name ?? "",
    doctorName: doctor?.name ?? "",
    doctorSpecialization: doctor?.specialization ?? "",
  });
});

export default router;
