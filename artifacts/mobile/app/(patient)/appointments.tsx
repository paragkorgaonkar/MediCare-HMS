import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppointmentCard } from "@/components/AppointmentCard";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { Colors } from "@/constants/colors";
import {
  listAppointments,
  updateAppointment,
} from "@workspace/api-client-react";

const STATUSES = ["all", "pending", "confirmed", "completed", "cancelled"] as const;
type StatusFilter = (typeof STATUSES)[number];

export default function PatientAppointmentsScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<StatusFilter>("all");

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["appointments", "patient", filter],
    queryFn: () =>
      listAppointments(filter !== "all" ? { status: filter } : {}),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) =>
      updateAppointment(id, { status: "cancelled" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
  });

  const handleCancel = (id: number) => {
    Alert.alert("Cancel Appointment", "Are you sure you want to cancel this appointment?", [
      { text: "No", style: "cancel" },
      {
        text: "Yes, Cancel",
        style: "destructive",
        onPress: () => cancelMutation.mutate(id),
      },
    ]);
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20 }]}>
        <Text style={[styles.title, { color: theme.text }]}>Appointments</Text>
        <Pressable
          onPress={() => router.push("/(patient)/book")}
          style={[styles.addBtn, { backgroundColor: Colors.primary }]}
        >
          <Feather name="plus" size={18} color="#fff" />
        </Pressable>
      </View>

      <View style={[styles.filters, { borderBottomColor: theme.border }]}>
        {STATUSES.map((s) => (
          <Pressable
            key={s}
            onPress={() => setFilter(s)}
            style={[
              styles.filterBtn,
              {
                borderBottomWidth: filter === s ? 2 : 0,
                borderBottomColor: Colors.primary,
              },
            ]}
          >
            <Text
              style={[
                styles.filterText,
                {
                  color: filter === s ? Colors.primary : theme.textSecondary,
                  fontFamily: filter === s ? "Inter_600SemiBold" : "Inter_400Regular",
                },
              ]}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.list}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 100 },
          ]}
          refreshing={isLoading}
          onRefresh={refetch}
          renderItem={({ item }) => (
            <View>
              <AppointmentCard appointment={item} showDoctor />
              {(item.status === "pending" || item.status === "confirmed") && (
                <Pressable
                  onPress={() => handleCancel(item.id)}
                  style={styles.cancelBtn}
                >
                  <Text style={styles.cancelText}>Cancel Appointment</Text>
                </Pressable>
              )}
            </View>
          )}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="calendar" size={40} color={theme.textTertiary} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                No appointments
              </Text>
              <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                {filter === "all"
                  ? "You haven't booked any appointments yet."
                  : `No ${filter} appointments.`}
              </Text>
              <Pressable
                onPress={() => router.push("/(patient)/book")}
                style={[styles.bookNowBtn, { backgroundColor: Colors.primary }]}
              >
                <Text style={styles.bookNowText}>Book Now</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  title: { fontSize: 24, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  filters: {
    flexDirection: "row",
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    marginBottom: 16,
  },
  filterBtn: { paddingVertical: 10, marginRight: 20 },
  filterText: { fontSize: 13 },
  list: { paddingHorizontal: 20, paddingTop: 4 },
  cancelBtn: {
    marginTop: -6,
    marginBottom: 12,
    paddingVertical: 8,
    alignItems: "center",
  },
  cancelText: {
    color: Colors.danger,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    fontWeight: "500" as const,
  },
  empty: {
    margin: 20,
    padding: 40,
    borderRadius: 20,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold", fontWeight: "700" as const, marginTop: 8 },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  bookNowBtn: { marginTop: 12, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  bookNowText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
});
