import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Card } from "@/components/ui/Card";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { Colors } from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";

type Patient = {
  id: number;
  userId: number;
  name: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  bloodType: string | null;
  address: string | null;
  emergencyContact: string | null;
  allergies: string | null;
  createdAt: string;
};

type Appointment = {
  id: number;
  status: string;
  appointmentDate: string;
  appointmentTime: string;
  doctorName: string;
  doctorSpecialization: string;
  reason: string | null;
};

function InfoRow({ icon, label, value, theme }: { icon: string; label: string; value: string | null | undefined; theme: typeof Colors.light }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Feather name={icon as any} size={15} color={theme.textTertiary} style={styles.infoIcon} />
      <View style={styles.infoText}>
        <Text style={[styles.infoLabel, { color: theme.textTertiary }]}>{label}</Text>
        <Text style={[styles.infoValue, { color: theme.text }]}>{value}</Text>
      </View>
    </View>
  );
}

export default function PatientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const { data: patient, isLoading } = useQuery<Patient>({
    queryKey: ["patient-detail", id],
    queryFn: () => customFetch<Patient>(`/api/patients/${id}`),
    enabled: !!id,
  });

  const { data: appointments } = useQuery<Appointment[]>({
    queryKey: ["patient-appointments", id],
    queryFn: () => customFetch<Appointment[]>(`/api/appointments?patientId=${id}`),
    enabled: !!id,
  });

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  const initials = patient?.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) ?? "?";

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
          <Feather name="arrow-left" size={22} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Patient Details</Text>
        <View style={{ width: 32 }} />
      </View>

      {isLoading ? (
        <View style={styles.content}>
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : !patient ? (
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: theme.textSecondary }]}>Patient not found.</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 30 }]}
          showsVerticalScrollIndicator={false}
        >
          <Card padding={20} style={styles.profileCard}>
            <View style={styles.avatarRow}>
              <View style={[styles.avatar, { backgroundColor: Colors.primaryLight }]}>
                <Text style={[styles.initials, { color: Colors.primary }]}>{initials}</Text>
              </View>
              <View style={styles.avatarInfo}>
                <Text style={[styles.name, { color: theme.text }]}>{patient.name}</Text>
                <Text style={[styles.email, { color: theme.textSecondary }]}>{patient.email}</Text>
                {patient.bloodType && (
                  <View style={[styles.bloodBadge, { backgroundColor: Colors.danger + "15" }]}>
                    <Text style={[styles.bloodText, { color: Colors.danger }]}>Blood: {patient.bloodType}</Text>
                  </View>
                )}
              </View>
            </View>
          </Card>

          <Card padding={20} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Personal Information</Text>
            <InfoRow icon="phone" label="Phone" value={patient.phone} theme={theme} />
            <InfoRow
              icon="calendar"
              label="Date of Birth"
              value={patient.dateOfBirth ? new Date(patient.dateOfBirth + "T00:00:00").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : null}
              theme={theme}
            />
            <InfoRow
              icon="user"
              label="Gender"
              value={patient.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : null}
              theme={theme}
            />
            <InfoRow icon="map-pin" label="Address" value={patient.address} theme={theme} />
            <InfoRow icon="alert-circle" label="Emergency Contact" value={patient.emergencyContact} theme={theme} />
            <InfoRow icon="thermometer" label="Allergies" value={patient.allergies} theme={theme} />
            {!patient.phone && !patient.dateOfBirth && !patient.gender && !patient.address && (
              <Text style={[styles.noInfo, { color: theme.textTertiary }]}>No additional information recorded.</Text>
            )}
          </Card>

          <Card padding={20} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Appointment History ({appointments?.length ?? 0})
            </Text>
            {!appointments || appointments.length === 0 ? (
              <Text style={[styles.noInfo, { color: theme.textTertiary }]}>No appointments found.</Text>
            ) : (
              appointments.slice().sort((a, b) => b.appointmentDate.localeCompare(a.appointmentDate)).map((appt) => (
                <View key={appt.id} style={[styles.apptRow, { borderTopColor: theme.borderLight }]}>
                  <View style={styles.apptMain}>
                    <Text style={[styles.apptDoctor, { color: theme.text }]}>Dr. {appt.doctorName}</Text>
                    <Text style={[styles.apptSpec, { color: theme.textSecondary }]}>{appt.doctorSpecialization}</Text>
                    <Text style={[styles.apptDate, { color: theme.textTertiary }]}>
                      {new Date(appt.appointmentDate + "T00:00:00").toLocaleDateString("en-US")} at {appt.appointmentTime}
                    </Text>
                    {appt.reason && (
                      <Text style={[styles.apptReason, { color: theme.textTertiary }]} numberOfLines={2}>
                        {appt.reason}
                      </Text>
                    )}
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(appt.status) + "20" }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(appt.status) }]}>
                      {appt.status.charAt(0).toUpperCase() + appt.status.slice(1)}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </Card>
        </ScrollView>
      )}
    </View>
  );
}

function getStatusColor(status: string) {
  switch (status) {
    case "confirmed": return Colors.success;
    case "pending": return Colors.warning;
    case "completed": return Colors.info;
    case "cancelled": return Colors.danger;
    default: return Colors.muted;
  }
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 14 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorText: { fontSize: 16, fontFamily: "Inter_400Regular" },
  profileCard: { marginBottom: 0 },
  avatarRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: { fontSize: 22, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  avatarInfo: { flex: 1, gap: 4 },
  name: { fontSize: 18, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  email: { fontSize: 13, fontFamily: "Inter_400Regular" },
  bloodBadge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, marginTop: 4 },
  bloodText: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  section: { marginBottom: 0 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const, marginBottom: 14 },
  infoRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 12 },
  infoIcon: { marginTop: 2 },
  infoText: { flex: 1 },
  infoLabel: { fontSize: 11, fontFamily: "Inter_400Regular", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 2 },
  infoValue: { fontSize: 14, fontFamily: "Inter_400Regular" },
  noInfo: { fontSize: 14, fontFamily: "Inter_400Regular", fontStyle: "italic" },
  apptRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  apptMain: { flex: 1, gap: 2 },
  apptDoctor: { fontSize: 14, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  apptSpec: { fontSize: 12, fontFamily: "Inter_400Regular" },
  apptDate: { fontSize: 12, fontFamily: "Inter_400Regular" },
  apptReason: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 4 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
});
