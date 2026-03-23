import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppointmentCard } from "@/components/AppointmentCard";
import { DoctorCard } from "@/components/DoctorCard";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { listAppointments, listDoctors } from "@workspace/api-client-react";

export default function PatientHomeScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const {
    data: appointments,
    isLoading: apptLoading,
    refetch: refetchAppts,
  } = useQuery({
    queryKey: ["appointments", "patient", "upcoming"],
    queryFn: () => listAppointments({ status: "pending" }),
  });

  const {
    data: doctors,
    isLoading: docLoading,
    refetch: refetchDocs,
  } = useQuery({
    queryKey: ["doctors"],
    queryFn: () => listDoctors(),
  });

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={[styles.container, { paddingTop: topPad + 20, paddingBottom: insets.bottom + 100 }]}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={
        <RefreshControl
          refreshing={apptLoading || docLoading}
          onRefresh={() => { refetchAppts(); refetchDocs(); }}
          tintColor={Colors.primary}
        />
      }
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: theme.textSecondary }]}>{greeting},</Text>
          <Text style={[styles.name, { color: theme.text }]}>
            {user?.name?.split(" ")[0] ?? "Patient"}
          </Text>
        </View>
        <Pressable
          style={[styles.notifBtn, { backgroundColor: theme.backgroundSecondary }]}
          onPress={() => router.push("/(patient)/appointments")}
        >
          <Feather name="bell" size={20} color={theme.text} />
        </Pressable>
      </View>

      <Pressable
        style={[styles.bookBanner, { backgroundColor: Colors.primary }]}
        onPress={() => router.push("/(patient)/book")}
      >
        <View>
          <Text style={styles.bannerTitle}>Book an Appointment</Text>
          <Text style={styles.bannerSubtitle}>Find a doctor and schedule today</Text>
        </View>
        <View style={styles.bannerIcon}>
          <Feather name="calendar" size={28} color="rgba(255,255,255,0.9)" />
        </View>
      </Pressable>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Upcoming Appointments</Text>
          <Pressable onPress={() => router.push("/(patient)/appointments")}>
            <Text style={[styles.seeAll, { color: Colors.primary }]}>See all</Text>
          </Pressable>
        </View>

        {apptLoading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : appointments && appointments.length > 0 ? (
          appointments.slice(0, 3).map((appt) => (
            <AppointmentCard
              key={appt.id}
              appointment={appt}
              onPress={() => router.push("/(patient)/appointments")}
              showDoctor
            />
          ))
        ) : (
          <View style={[styles.empty, { backgroundColor: theme.backgroundSecondary }]}>
            <Feather name="calendar" size={32} color={theme.textTertiary} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No upcoming appointments
            </Text>
            <Pressable onPress={() => router.push("/(patient)/book")}>
              <Text style={[styles.bookLink, { color: Colors.primary }]}>Book one now</Text>
            </Pressable>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Our Doctors</Text>
        </View>
        {docLoading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : doctors && doctors.length > 0 ? (
          doctors.slice(0, 3).map((doc) => (
            <DoctorCard
              key={doc.id}
              doctor={doc}
              onBook={() => router.push({ pathname: "/(patient)/book", params: { doctorId: String(doc.id) } })}
            />
          ))
        ) : (
          <View style={[styles.empty, { backgroundColor: theme.backgroundSecondary }]}>
            <Feather name="users" size={32} color={theme.textTertiary} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No doctors available yet
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular" },
  name: { fontSize: 24, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  notifBtn: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  bookBanner: {
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 6,
  },
  bannerTitle: { color: "#fff", fontSize: 17, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  bannerSubtitle: { color: "rgba(255,255,255,0.8)", fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  bannerIcon: {
    width: 52,
    height: 52,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  seeAll: { fontSize: 13, fontFamily: "Inter_500Medium", fontWeight: "500" as const },
  empty: { padding: 24, borderRadius: 16, alignItems: "center", gap: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  bookLink: { fontSize: 14, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const, marginTop: 4 },
});
