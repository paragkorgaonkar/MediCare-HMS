import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import React from "react";
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppointmentCard } from "@/components/AppointmentCard";
import { StatCard } from "@/components/StatCard";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { getDashboardStats, listAppointments, listDoctors } from "@workspace/api-client-react";

export default function StaffDashboardScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const {
    data: stats,
    isLoading: statsLoading,
    refetch: refetchStats,
  } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => getDashboardStats(),
  });

  const {
    data: todayAppts,
    isLoading: apptLoading,
    refetch: refetchAppts,
  } = useQuery({
    queryKey: ["appointments", "today"],
    queryFn: () => {
      const today = new Date().toISOString().split("T")[0]!;
      return listAppointments({ date: today });
    },
  });

  const { data: doctors } = useQuery({
    queryKey: ["doctors"],
    queryFn: () => listDoctors(),
  });

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: topPad + 20, paddingBottom: insets.bottom + 100 },
      ]}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={
        <RefreshControl
          refreshing={statsLoading || apptLoading}
          onRefresh={() => { refetchStats(); refetchAppts(); }}
          tintColor={Colors.primary}
        />
      }
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.todayText, { color: theme.textSecondary }]}>{today}</Text>
          <Text style={[styles.welcomeText, { color: theme.text }]}>
            Hello, {user?.name?.split(" ")[0] ?? "Staff"}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: Colors.primaryLight }]}>
          <Text style={[styles.badgeText, { color: Colors.primary }]}>
            {user?.role === "admin" ? "Admin" : "Staff"}
          </Text>
        </View>
      </View>

      <Text style={[styles.sectionTitle, { color: theme.text }]}>Overview</Text>
      {statsLoading ? (
        <View style={styles.statsGrid}>
          {[1, 2, 3, 4].map((i) => (
            <View key={i} style={styles.statSkeletonWrap}>
              <SkeletonCard />
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.statsGrid}>
          <StatCard
            label="Patients"
            value={stats?.totalPatients ?? 0}
            icon="users"
            color={Colors.primary}
          />
          <StatCard
            label="Doctors"
            value={stats?.totalDoctors ?? 0}
            icon="briefcase"
            color={Colors.success}
          />
          <StatCard
            label="Today"
            value={stats?.todayAppointments ?? 0}
            icon="calendar"
            color={Colors.warning}
          />
          <StatCard
            label="Pending"
            value={stats?.pendingAppointments ?? 0}
            icon="clock"
            color={Colors.danger}
          />
        </View>
      )}

      <View style={styles.statusRow}>
        {[
          { label: "Confirmed", value: stats?.confirmedAppointments ?? 0, color: Colors.success },
          { label: "Completed", value: stats?.completedAppointments ?? 0, color: Colors.info },
        ].map((s) => (
          <View
            key={s.label}
            style={[styles.statusCard, { backgroundColor: s.color + "14", borderColor: s.color + "30" }]}
          >
            <Text style={[styles.statusValue, { color: s.color }]}>{s.value}</Text>
            <Text style={[styles.statusLabel, { color: s.color }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Doctors</Text>
        <Text
          style={[styles.seeAll, { color: Colors.primary }]}
          onPress={() => router.push("/(staff)/patients")}
        >
          Patients →
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.doctorsScroll}>
        {(doctors ?? []).map((doc) => (
          <TouchableOpacity
            key={doc.id}
            style={[styles.doctorChip, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}
            onPress={() => router.push(`/(staff)/doctor-schedule?id=${doc.id}&name=${encodeURIComponent(doc.name ?? "")}`)}
            activeOpacity={0.75}
          >
            <View style={[styles.docInitialBadge, { backgroundColor: Colors.primaryLight }]}>
              <Text style={[styles.docInitial, { color: Colors.primary }]}>
                {(doc.name ?? "D").split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
              </Text>
            </View>
            <View>
              <Text style={[styles.docName, { color: theme.text }]} numberOfLines={1}>Dr. {(doc.name ?? "").split(" ").slice(-1)[0]}</Text>
              <Text style={[styles.docSpec, { color: theme.textSecondary }]} numberOfLines={1}>{doc.specialization}</Text>
            </View>
            <Feather name="calendar" size={14} color={Colors.primary} />
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Today's Appointments</Text>
        <Text
          style={[styles.seeAll, { color: Colors.primary }]}
          onPress={() => router.push("/(staff)/appointments")}
        >
          See all
        </Text>
      </View>

      {apptLoading ? (
        <>
          <SkeletonCard />
          <SkeletonCard />
        </>
      ) : todayAppts && todayAppts.length > 0 ? (
        todayAppts.slice(0, 4).map((appt) => (
          <AppointmentCard
            key={appt.id}
            appointment={appt}
            showDoctor
            showPatient
            onPress={() => router.push("/(staff)/appointments")}
          />
        ))
      ) : (
        <View style={[styles.empty, { backgroundColor: theme.backgroundSecondary }]}>
          <Feather name="check-circle" size={32} color={Colors.success} />
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            No appointments scheduled for today
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  todayText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  welcomeText: { fontSize: 22, fontFamily: "Inter_700Bold", fontWeight: "700" as const, marginTop: 2 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  badgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold", fontWeight: "700" as const, marginBottom: 14 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 12 },
  statSkeletonWrap: { flex: 1, minWidth: "45%" },
  statusRow: { flexDirection: "row", gap: 12, marginBottom: 24 },
  statusCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    alignItems: "center",
  },
  statusValue: { fontSize: 24, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  statusLabel: { fontSize: 12, fontFamily: "Inter_500Medium", fontWeight: "500" as const, marginTop: 2 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  seeAll: { fontSize: 13, fontFamily: "Inter_500Medium", fontWeight: "500" as const },
  empty: { padding: 24, borderRadius: 16, alignItems: "center", gap: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  doctorsScroll: { marginBottom: 24, marginHorizontal: -20 },
  doctorChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    marginLeft: 20,
    marginRight: 4,
  },
  docInitialBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  docInitial: { fontSize: 12, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  docName: { fontSize: 13, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const, maxWidth: 100 },
  docSpec: { fontSize: 11, fontFamily: "Inter_400Regular" },
});
