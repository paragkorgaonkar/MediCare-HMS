import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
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
import { getDoctorSchedule } from "@workspace/api-client-react";

type ScheduleAppointment = {
  id: number;
  patientId: number;
  patientName: string;
  appointmentDate: string;
  appointmentTime: string;
  status: string;
  reason?: string;
};

function getStatusColor(status: string) {
  switch (status) {
    case "confirmed": return Colors.success;
    case "pending": return Colors.warning;
    case "completed": return Colors.info;
    case "cancelled": return Colors.danger;
    default: return Colors.muted;
  }
}

function addDays(dateStr: string, days: number) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0]!;
}

function formatDate(dateStr: string) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function DoctorScheduleScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const today = new Date().toISOString().split("T")[0]!;
  const [selectedDate, setSelectedDate] = useState(today);

  const { data, isLoading } = useQuery({
    queryKey: ["doctor-schedule", id, selectedDate],
    queryFn: () => getDoctorSchedule(Number(id), { date: selectedDate }),
    enabled: !!id,
  });

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  const dateTabs = Array.from({ length: 7 }, (_, i) => addDays(today, i));

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
          <Feather name="arrow-left" size={22} color={theme.text} />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
            {name ? `Dr. ${name}` : "Doctor Schedule"}
          </Text>
          <Text style={[styles.headerSub, { color: theme.textSecondary }]}>Schedule</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <View>
        <FlatList
          horizontal
          data={dateTabs}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dateTabs}
          renderItem={({ item }) => {
            const isSelected = item === selectedDate;
            const label = formatDate(item);
            return (
              <TouchableOpacity
                onPress={() => setSelectedDate(item)}
                style={[
                  styles.dateTab,
                  {
                    backgroundColor: isSelected ? Colors.primary : theme.backgroundSecondary,
                    borderColor: isSelected ? Colors.primary : theme.border,
                  },
                ]}
                activeOpacity={0.75}
              >
                <Text style={[styles.dateTabText, { color: isSelected ? "#fff" : theme.text }]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {isLoading ? (
        <View style={styles.content}>
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : (
        <FlatList
          data={data?.appointments ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 30 }]}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="calendar" size={36} color={theme.textTertiary} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>No Appointments</Text>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                No appointments scheduled for {formatDate(selectedDate)}.
              </Text>
            </View>
          }
          renderItem={({ item }: { item: ScheduleAppointment }) => (
            <Card style={styles.apptCard} padding={16}>
              <View style={styles.apptRow}>
                <View style={[styles.timeBadge, { backgroundColor: Colors.primaryLight }]}>
                  <Feather name="clock" size={13} color={Colors.primary} />
                  <Text style={[styles.timeText, { color: Colors.primary }]}>{item.appointmentTime}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + "20" }]}>
                  <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
                    {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                  </Text>
                </View>
              </View>
              <Text style={[styles.patientName, { color: theme.text }]}>{item.patientName}</Text>
              {item.reason && (
                <Text style={[styles.reason, { color: theme.textSecondary }]} numberOfLines={2}>
                  {item.reason}
                </Text>
              )}
            </Card>
          )}
        />
      )}
    </View>
  );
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
  headerText: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  dateTabs: { paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  dateTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  dateTabText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 10 },
  apptCard: {},
  apptRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
  timeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  timeText: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  patientName: { fontSize: 16, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  reason: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 4 },
  empty: { margin: 20, padding: 40, borderRadius: 20, alignItems: "center", gap: 8 },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const, marginTop: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
