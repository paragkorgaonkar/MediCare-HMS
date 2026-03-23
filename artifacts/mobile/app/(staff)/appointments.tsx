import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppointmentCard } from "@/components/AppointmentCard";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { Badge, getStatusVariant } from "@/components/ui/Badge";
import { Colors } from "@/constants/colors";
import { listAppointments, updateAppointment, UpdateAppointmentRequestStatus } from "@workspace/api-client-react";

const STATUSES = ["all", "pending", "confirmed", "completed", "cancelled"] as const;
type StatusFilter = (typeof STATUSES)[number];

const NEXT_ACTIONS: Record<string, { label: string; newStatus: UpdateAppointmentRequestStatus; color: string }[]> = {
  pending: [
    { label: "Confirm", newStatus: UpdateAppointmentRequestStatus.confirmed, color: Colors.success },
    { label: "Cancel", newStatus: UpdateAppointmentRequestStatus.cancelled, color: Colors.danger },
  ],
  confirmed: [
    { label: "Mark Completed", newStatus: UpdateAppointmentRequestStatus.completed, color: Colors.info },
    { label: "Cancel", newStatus: UpdateAppointmentRequestStatus.cancelled, color: Colors.danger },
  ],
};

export default function StaffAppointmentsScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<StatusFilter>("all");

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["appointments", "staff", filter],
    queryFn: () =>
      listAppointments(filter !== "all" ? { status: filter } : {}),
  });

  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: UpdateAppointmentRequestStatus }) =>
      updateAppointment(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
    onError: () => Alert.alert("Error", "Failed to update appointment status."),
  });

  const handleAction = (id: number, action: { label: string; newStatus: UpdateAppointmentRequestStatus }) => {
    Alert.alert(
      action.label,
      `Are you sure you want to ${action.label.toLowerCase()} this appointment?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: action.label,
          onPress: () => mutation.mutate({ id, status: action.newStatus }),
        },
      ]
    );
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20 }]}>
        <Text style={[styles.title, { color: theme.text }]}>All Appointments</Text>
      </View>

      <View style={[styles.filters, { borderBottomColor: theme.border }]}>
        {STATUSES.map((s) => (
          <Pressable
            key={s}
            onPress={() => setFilter(s)}
            style={[
              styles.filterBtn,
              { borderBottomWidth: filter === s ? 2 : 0, borderBottomColor: Colors.primary },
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
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
          refreshing={isLoading}
          onRefresh={refetch}
          renderItem={({ item }) => (
            <View style={styles.itemWrap}>
              <AppointmentCard appointment={item} showDoctor showPatient />
              {NEXT_ACTIONS[item.status] && (
                <View style={styles.actionsRow}>
                  {NEXT_ACTIONS[item.status]!.map((action) => (
                    <TouchableOpacity
                      key={action.newStatus}
                      onPress={() => handleAction(item.id, action)}
                      style={[styles.actionBtn, { backgroundColor: action.color + "18", borderColor: action.color + "40" }]}
                    >
                      <Text style={[styles.actionText, { color: action.color }]}>
                        {action.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="calendar" size={36} color={theme.textTertiary} />
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                No {filter === "all" ? "" : filter} appointments
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 24, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  filters: {
    flexDirection: "row",
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    marginBottom: 16,
  },
  filterBtn: { paddingVertical: 10, marginRight: 16 },
  filterText: { fontSize: 13 },
  list: { paddingHorizontal: 20 },
  itemWrap: { marginBottom: 4 },
  actionsRow: { flexDirection: "row", gap: 8, marginTop: -2, marginBottom: 12 },
  actionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
  },
  actionText: { fontSize: 13, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  empty: { margin: 20, padding: 40, borderRadius: 20, alignItems: "center", gap: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
