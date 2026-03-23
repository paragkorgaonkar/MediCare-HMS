import { Router, type IRouter } from "express";
import { db, medicalRecordsTable, patientsTable, doctorsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";

const router: IRouter = Router();

async function enrichRecord(record: { id: number; patientId: number; doctorId: number; diagnosis: string; prescription: string | null; notes: string | null; recordDate: string; createdAt: Date }) {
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
}

router.get("/medical-records", requireAuth, async (req, res) => {
  const { patientId } = req.query as Record<string, string>;
  const { user } = req;

  let resolvedPatientId: number | null = null;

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
    resolvedPatientId = patientRow.id;
  } else if (user?.role === "staff" || user?.role === "admin") {
    if (patientId) {
      resolvedPatientId = parseInt(patientId);
      if (isNaN(resolvedPatientId)) {
        res.status(400).json({ error: "Bad Request", message: "Invalid patientId" });
        return;
      }
    }
  } else {
    res.status(403).json({ error: "Forbidden", message: "Insufficient permissions" });
    return;
  }

  const records = resolvedPatientId !== null
    ? await db.select({
        id: medicalRecordsTable.id,
        patientId: medicalRecordsTable.patientId,
        doctorId: medicalRecordsTable.doctorId,
        diagnosis: medicalRecordsTable.diagnosis,
        prescription: medicalRecordsTable.prescription,
        notes: medicalRecordsTable.notes,
        recordDate: medicalRecordsTable.recordDate,
        createdAt: medicalRecordsTable.createdAt,
      }).from(medicalRecordsTable).where(eq(medicalRecordsTable.patientId, resolvedPatientId))
    : await db.select({
        id: medicalRecordsTable.id,
        patientId: medicalRecordsTable.patientId,
        doctorId: medicalRecordsTable.doctorId,
        diagnosis: medicalRecordsTable.diagnosis,
        prescription: medicalRecordsTable.prescription,
        notes: medicalRecordsTable.notes,
        recordDate: medicalRecordsTable.recordDate,
        createdAt: medicalRecordsTable.createdAt,
      }).from(medicalRecordsTable);

  const enriched = await Promise.all(records.map(enrichRecord));
  res.json(enriched);
});

router.post("/medical-records", requireAuth, requireRole("staff", "admin"), async (req, res) => {
  const { patientId, diagnosis, prescription, notes, recordDate } = req.body;

  if (!patientId || !diagnosis || !recordDate) {
    res.status(400).json({ error: "Bad Request", message: "patientId, diagnosis, and recordDate are required" });
    return;
  }

  const [doctorRow] = await db
    .select({ id: doctorsTable.id })
    .from(doctorsTable)
    .where(eq(doctorsTable.userId, req.user!.userId))
    .limit(1);

  if (!doctorRow) {
    res.status(403).json({ error: "Forbidden", message: "Only doctors (staff with a doctor record) can create medical records" });
    return;
  }

  const [record] = await db
    .insert(medicalRecordsTable)
    .values({
      patientId,
      doctorId: doctorRow.id,
      diagnosis,
      prescription,
      notes,
      recordDate,
    })
    .returning();

  const enriched = await enrichRecord(record);
  res.status(201).json(enriched);
});

export default router;
