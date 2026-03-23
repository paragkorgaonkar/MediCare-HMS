import { Router, type IRouter } from "express";
import { db, appointmentsTable, patientsTable, doctorsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/appointments", requireAuth, async (req, res) => {
  const { patientId, doctorId, status, date } = req.query as Record<string, string>;

  const { user } = req;

  let ownPatientId: number | null = null;
  if (user?.role === "patient") {
    const [patientRow] = await db
      .select({ id: patientsTable.id })
      .from(patientsTable)
      .where(eq(patientsTable.userId, user.userId))
      .limit(1);
    if (!patientRow) {
      res.json([]);
      return;
    }
    ownPatientId = patientRow.id;
  }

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
    if (ownPatientId !== null && a.patientId !== ownPatientId) return false;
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
  const id = parseInt(String(req.params["id"]));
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

  if (req.user?.role === "patient") {
    const [patientRow] = await db
      .select({ id: patientsTable.id })
      .from(patientsTable)
      .where(eq(patientsTable.userId, req.user.userId))
      .limit(1);
    if (!patientRow || appt.patientId !== patientRow.id) {
      res.status(403).json({ error: "Forbidden", message: "Access denied" });
      return;
    }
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

  let resolvedPatientId: number | undefined;

  if (req.user?.role === "patient") {
    const [ownPatientRow] = await db
      .select({ id: patientsTable.id })
      .from(patientsTable)
      .where(eq(patientsTable.userId, req.user.userId))
      .limit(1);
    if (!ownPatientRow) {
      res.status(403).json({ error: "Forbidden", message: "No patient record found for this user" });
      return;
    }
    resolvedPatientId = ownPatientRow.id;
  } else if (req.user?.role === "staff" || req.user?.role === "admin") {
    if (!patientId) {
      res.status(400).json({ error: "Bad Request", message: "patientId is required" });
      return;
    }
    resolvedPatientId = parseInt(patientId);
    if (isNaN(resolvedPatientId)) {
      res.status(400).json({ error: "Bad Request", message: "Invalid patientId" });
      return;
    }
  } else {
    res.status(403).json({ error: "Forbidden", message: "Insufficient permissions" });
    return;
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
  const id = parseInt(String(req.params["id"]));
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

  if (req.user?.role === "patient") {
    const [patientRow] = await db
      .select({ id: patientsTable.id })
      .from(patientsTable)
      .where(eq(patientsTable.userId, req.user.userId))
      .limit(1);
    if (!patientRow || existing.patientId !== patientRow.id) {
      res.status(403).json({ error: "Forbidden", message: "Access denied" });
      return;
    }
    const allowedStatuses = ["cancelled"];
    if (status !== undefined && !allowedStatuses.includes(status)) {
      res.status(403).json({ error: "Forbidden", message: "Patients can only cancel appointments" });
      return;
    }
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
