import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppointmentCard } from "@/components/AppointmentCard";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { Badge, getStatusVariant } from "@/components/ui/Badge";
import { Colors } from "@/constants/colors";
import {
  useListAppointments,
  useUpdateAppointment,
  UpdateAppointmentRequestStatus,
} from "@workspace/api-client-react";

const STATUSES = ["all", "pending", "confirmed", "completed", "cancelled"] as const;
type StatusFilter = (typeof STATUSES)[number];

const TIME_SLOTS = [
  "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "02:00 PM", "02:30 PM",
  "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM",
];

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

type RescheduleTarget = { id: number; date: string; time: string };

export default function StaffAppointmentsScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const [filter, setFilter] = useState<StatusFilter>("all");
  const [rescheduleTarget, setRescheduleTarget] = useState<RescheduleTarget | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");

  const { data, isLoading, refetch } = useListAppointments(
    filter !== "all" ? { status: filter } : {}
  );

  const mutation = useUpdateAppointment({
    mutation: {
      onSuccess: () => {
        refetch();
        setRescheduleTarget(null);
      },
      onError: () => Alert.alert("Error", "Failed to update appointment."),
    },
  });

  const handleAction = (id: number, action: { label: string; newStatus: UpdateAppointmentRequestStatus }) => {
    Alert.alert(
      action.label,
      `Are you sure you want to ${action.label.toLowerCase()} this appointment?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: action.label,
          onPress: () => mutation.mutate({ id, data: { status: action.newStatus } }),
        },
      ]
    );
  };

  const openReschedule = (id: number, date: string, time: string) => {
    setNewDate(date);
    setNewTime(time);
    setRescheduleTarget({ id, date, time });
  };

  const submitReschedule = () => {
    if (!rescheduleTarget) return;
    if (!newDate || !newTime) {
      Alert.alert("Required", "Please select a new date and time.");
      return;
    }
    mutation.mutate({
      id: rescheduleTarget.id,
      data: { appointmentDate: newDate, appointmentTime: newTime },
    });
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
          renderItem={({ item }) => {
            const actions = NEXT_ACTIONS[item.status] ?? [];
            const canReschedule = item.status === "pending" || item.status === "confirmed";
            return (
              <View>
                <AppointmentCard appointment={item} showDoctor showPatient />
                {(actions.length > 0 || canReschedule) && (
                  <View style={styles.actionRow}>
                    {actions.map((action) => (
                      <TouchableOpacity
                        key={action.label}
                        style={[styles.actionBtn, { backgroundColor: action.color + "18", borderColor: action.color + "40" }]}
                        onPress={() => handleAction(item.id, action)}
                        activeOpacity={0.75}
                      >
                        <Text style={[styles.actionText, { color: action.color }]}>{action.label}</Text>
                      </TouchableOpacity>
                    ))}
                    {canReschedule && (
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: Colors.primary + "18", borderColor: Colors.primary + "40" }]}
                        onPress={() => openReschedule(item.id, item.appointmentDate, item.appointmentTime)}
                        activeOpacity={0.75}
                      >
                        <Feather name="calendar" size={13} color={Colors.primary} />
                        <Text style={[styles.actionText, { color: Colors.primary }]}>Reschedule</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="calendar" size={40} color={theme.textTertiary} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>No appointments</Text>
              <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                {filter === "all" ? "No appointments found." : `No ${filter} appointments.`}
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={rescheduleTarget !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setRescheduleTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Reschedule Appointment</Text>
              <TouchableOpacity onPress={() => setRescheduleTarget(null)} hitSlop={10}>
                <Feather name="x" size={22} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.modalLabel, { color: theme.textSecondary }]}>New Date (YYYY-MM-DD)</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: newDate ? Colors.primary : theme.border }]}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={theme.textTertiary}
              value={newDate}
              onChangeText={setNewDate}
            />

            <Text style={[styles.modalLabel, { color: theme.textSecondary, marginTop: 14 }]}>New Time</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.timeScroll}>
              <View style={styles.timeRow}>
                {TIME_SLOTS.map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setNewTime(t)}
                    style={[
                      styles.timeChip,
                      {
                        backgroundColor: newTime === t ? Colors.primary : theme.backgroundSecondary,
                        borderColor: newTime === t ? Colors.primary : theme.border,
                      },
                    ]}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.timeChipText, { color: newTime === t ? "#fff" : theme.text }]}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <TouchableOpacity
              style={[styles.confirmBtn, { backgroundColor: Colors.primary, opacity: mutation.isPending ? 0.7 : 1 }]}
              onPress={submitReschedule}
              disabled={mutation.isPending}
              activeOpacity={0.85}
            >
              <Text style={styles.confirmBtnText}>
                {mutation.isPending ? "Saving..." : "Save Changes"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  title: { fontSize: 24, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  filters: {
    flexDirection: "row",
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    marginBottom: 16,
  },
  filterBtn: { paddingVertical: 10, marginRight: 20 },
  filterText: { fontSize: 13 },
  list: { paddingHorizontal: 20, paddingTop: 4 },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: -6,
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  actionText: { fontSize: 13, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  empty: {
    margin: 20,
    padding: 40,
    borderRadius: 20,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold", fontWeight: "700" as const, marginTop: 8 },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  modalLabel: { fontSize: 13, fontFamily: "Inter_500Medium", fontWeight: "500" as const, marginBottom: 8 },
  modalInput: {
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 14,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  timeScroll: { marginBottom: 20 },
  timeRow: { flexDirection: "row", gap: 8 },
  timeChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  timeChipText: { fontSize: 13, fontFamily: "Inter_500Medium", fontWeight: "500" as const },
  confirmBtn: {
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  confirmBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
});
