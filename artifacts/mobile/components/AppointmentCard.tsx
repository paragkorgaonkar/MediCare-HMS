import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { Badge, getStatusVariant } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Colors } from "@/constants/colors";

interface Appointment {
  id: number;
  patientId: number;
  doctorId: number;
  patientName?: string;
  doctorName?: string;
  doctorSpecialization?: string;
  appointmentDate: string;
  appointmentTime: string;
  status: string;
  reason?: string | null;
}

interface AppointmentCardProps {
  appointment: Appointment;
  onPress?: () => void;
  showPatient?: boolean;
  showDoctor?: boolean;
}

export function AppointmentCard({
  appointment,
  onPress,
  showPatient = false,
  showDoctor = true,
}: AppointmentCardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const date = new Date(appointment.appointmentDate + "T00:00:00");
  const formatted = date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress?.();
  };

  return (
    <Pressable onPress={handlePress} disabled={!onPress}>
      {({ pressed }) => (
        <Card
          style={[styles.card, { opacity: pressed ? 0.9 : 1 }]}
          padding={16}
        >
          <View style={styles.header}>
            <View style={styles.dateBox}>
              <Text style={[styles.dateText, { color: Colors.primary }]}>
                {date.getDate()}
              </Text>
              <Text style={[styles.monthText, { color: Colors.primary }]}>
                {date.toLocaleDateString("en-US", { month: "short" })}
              </Text>
            </View>
            <View style={styles.info}>
              {showDoctor && appointment.doctorName && (
                <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
                  Dr. {appointment.doctorName}
                </Text>
              )}
              {showPatient && appointment.patientName && (
                <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
                  {appointment.patientName}
                </Text>
              )}
              {appointment.doctorSpecialization && (
                <Text style={[styles.spec, { color: theme.textSecondary }]} numberOfLines={1}>
                  {appointment.doctorSpecialization}
                </Text>
              )}
              <View style={styles.timeRow}>
                <Feather name="clock" size={12} color={theme.textTertiary} />
                <Text style={[styles.time, { color: theme.textTertiary }]}>
                  {formatted} • {appointment.appointmentTime}
                </Text>
              </View>
            </View>
            <Badge
              label={appointment.status}
              variant={getStatusVariant(appointment.status)}
            />
          </View>
          {appointment.reason && (
            <Text style={[styles.reason, { color: theme.textSecondary }]} numberOfLines={2}>
              {appointment.reason}
            </Text>
          )}
        </Card>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12 },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  dateBox: {
    width: 44,
    height: 50,
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  dateText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    fontWeight: "700" as const,
    lineHeight: 22,
  },
  monthText: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    fontWeight: "500" as const,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  info: { flex: 1, gap: 2 },
  name: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600" as const,
  },
  spec: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  time: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  reason: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
  },
});
