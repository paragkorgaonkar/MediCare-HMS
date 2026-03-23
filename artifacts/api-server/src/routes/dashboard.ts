import { Router, type IRouter } from "express";
import { db, patientsTable, doctorsTable, appointmentsTable } from "@workspace/db";
import { count, eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";

const router: IRouter = Router();

router.get("/dashboard/stats", requireAuth, requireRole("staff", "admin"), async (req, res) => {
  const today = new Date().toISOString().split("T")[0]!;

  const [totalPatientsResult] = await db.select({ count: count() }).from(patientsTable);
  const [totalDoctorsResult] = await db.select({ count: count() }).from(doctorsTable);

  const [todayApptResult] = await db
    .select({ count: count() })
    .from(appointmentsTable)
    .where(eq(appointmentsTable.appointmentDate, today));

  const [pendingResult] = await db
    .select({ count: count() })
    .from(appointmentsTable)
    .where(eq(appointmentsTable.status, "pending"));

  const [confirmedResult] = await db
    .select({ count: count() })
    .from(appointmentsTable)
    .where(eq(appointmentsTable.status, "confirmed"));

  const [completedResult] = await db
    .select({ count: count() })
    .from(appointmentsTable)
    .where(eq(appointmentsTable.status, "completed"));

  res.json({
    totalPatients: Number(totalPatientsResult?.count ?? 0),
    totalDoctors: Number(totalDoctorsResult?.count ?? 0),
    todayAppointments: Number(todayApptResult?.count ?? 0),
    pendingAppointments: Number(pendingResult?.count ?? 0),
    confirmedAppointments: Number(confirmedResult?.count ?? 0),
    completedAppointments: Number(completedResult?.count ?? 0),
  });
});

export default router;
