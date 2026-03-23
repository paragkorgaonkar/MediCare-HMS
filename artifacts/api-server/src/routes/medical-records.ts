import { Router, type IRouter } from "express";
import { db, medicalRecordsTable, patientsTable, doctorsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/medical-records", requireAuth, async (req, res) => {
  const { patientId } = req.query as Record<string, string>;

  let query = db
    .select({
      id: medicalRecordsTable.id,
      patientId: medicalRecordsTable.patientId,
      doctorId: medicalRecordsTable.doctorId,
      diagnosis: medicalRecordsTable.diagnosis,
      prescription: medicalRecordsTable.prescription,
      notes: medicalRecordsTable.notes,
      recordDate: medicalRecordsTable.recordDate,
      createdAt: medicalRecordsTable.createdAt,
    })
    .from(medicalRecordsTable);

  const records = patientId
    ? await query.where(eq(medicalRecordsTable.patientId, parseInt(patientId)))
    : await query;

  const enriched = await Promise.all(
    records.map(async (record) => {
      const [patient] = await db
        .select({ name: usersTable.name })
        .from(patientsTable)
        .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
        .where(eq(patientsTable.id, record.patientId))
        .limit(1);

      const [doctor] = await db
        .select({ name: usersTable.name })
        .from(doctorsTable)
        .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
        .where(eq(doctorsTable.id, record.doctorId))
        .limit(1);

      return {
        ...record,
        patientName: patient?.name ?? "",
        doctorName: doctor?.name ?? "",
      };
    })
  );

  res.json(enriched);
});

router.post("/medical-records", requireAuth, async (req, res) => {
  const { patientId, diagnosis, prescription, notes, recordDate } = req.body;

  if (!patientId || !diagnosis || !recordDate) {
    res.status(400).json({ error: "Bad Request", message: "patientId, diagnosis, and recordDate are required" });
    return;
  }

  const doctorId = req.user?.userId;

  let resolvedDoctorId: number | undefined;
  if (doctorId) {
    const [doctor] = await db
      .select({ id: doctorsTable.id })
      .from(doctorsTable)
      .where(eq(doctorsTable.userId, doctorId))
      .limit(1);
    resolvedDoctorId = doctor?.id;
  }

  if (!resolvedDoctorId) {
    const [anyDoctor] = await db.select({ id: doctorsTable.id }).from(doctorsTable).limit(1);
    resolvedDoctorId = anyDoctor?.id;
  }

  if (!resolvedDoctorId) {
    res.status(400).json({ error: "Bad Request", message: "No doctor found to associate this record" });
    return;
  }

  const [record] = await db
    .insert(medicalRecordsTable)
    .values({
      patientId,
      doctorId: resolvedDoctorId,
      diagnosis,
      prescription,
      notes,
      recordDate,
    })
    .returning();

  const [patient] = await db
    .select({ name: usersTable.name })
    .from(patientsTable)
    .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
    .where(eq(patientsTable.id, record.patientId))
    .limit(1);

  const [doctor] = await db
    .select({ name: usersTable.name })
    .from(doctorsTable)
    .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
    .where(eq(doctorsTable.id, record.doctorId))
    .limit(1);

  res.status(201).json({
    ...record,
    patientName: patient?.name ?? "",
    doctorName: doctor?.name ?? "",
  });
});

export default router;
