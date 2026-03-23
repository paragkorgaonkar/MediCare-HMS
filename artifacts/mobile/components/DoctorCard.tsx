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
import { Card } from "@/components/ui/Card";
import { Colors } from "@/constants/colors";

interface Doctor {
  id: number;
  name: string;
  specialization: string;
  experience?: number | null;
  consultationFee?: number | string | null;
  availableDays?: string | null;
  availableHours?: string | null;
  qualification?: string | null;
}

interface DoctorCardProps {
  doctor: Doctor;
  onPress?: () => void;
  onBook?: () => void;
}

const SPECIALIZATION_COLORS: Record<string, string> = {
  Cardiology: "#FF6B6B",
  Neurology: "#4ECDC4",
  Orthopedics: "#45B7D1",
  Pediatrics: "#96CEB4",
  Dermatology: "#FFEAA7",
  Gynecology: "#DDA0DD",
  Ophthalmology: "#98D8C8",
  Psychiatry: "#F0A500",
  General: "#74B9FF",
  Surgery: "#E17055",
};

export function DoctorCard({ doctor, onPress, onBook }: DoctorCardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const specColor = SPECIALIZATION_COLORS[doctor.specialization] ?? Colors.primary;
  const initials = doctor.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const handlePress = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  const handleBook = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onBook?.();
  };

  return (
    <Pressable onPress={handlePress} disabled={!onPress}>
      {({ pressed }) => (
        <Card style={[styles.card, { opacity: pressed ? 0.9 : 1 }]} padding={16}>
          <View style={styles.header}>
            <View style={[styles.avatar, { backgroundColor: specColor + "20" }]}>
              <Text style={[styles.initials, { color: specColor }]}>{initials}</Text>
            </View>
            <View style={styles.info}>
              <Text style={[styles.name, { color: theme.text }]}>Dr. {doctor.name}</Text>
              <Text style={[styles.spec, { color: Colors.primary }]}>
                {doctor.specialization}
              </Text>
              {doctor.qualification && (
                <Text style={[styles.qual, { color: theme.textTertiary }]}>
                  {doctor.qualification}
                </Text>
              )}
            </View>
          </View>

          <View style={[styles.divider, { borderColor: theme.borderLight }]} />

          <View style={styles.meta}>
            {doctor.experience && (
              <View style={styles.metaItem}>
                <Feather name="award" size={13} color={theme.textTertiary} />
                <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                  {doctor.experience}y exp.
                </Text>
              </View>
            )}
            {doctor.availableHours && (
              <View style={styles.metaItem}>
                <Feather name="clock" size={13} color={theme.textTertiary} />
                <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                  {doctor.availableHours}
                </Text>
              </View>
            )}
            {doctor.consultationFee && (
              <View style={styles.metaItem}>
                <Feather name="dollar-sign" size={13} color={theme.textTertiary} />
                <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                  ${doctor.consultationFee}
                </Text>
              </View>
            )}
          </View>

          {onBook && (
            <Pressable
              onPress={handleBook}
              style={({ pressed: p }) => [
                styles.bookBtn,
                { backgroundColor: Colors.primary, opacity: p ? 0.85 : 1 },
              ]}
            >
              <Text style={styles.bookText}>Book Appointment</Text>
            </Pressable>
          )}
        </Card>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12 },
  header: { flexDirection: "row", gap: 12, alignItems: "center" },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    fontWeight: "700" as const,
  },
  info: { flex: 1 },
  name: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600" as const,
  },
  spec: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    fontWeight: "500" as const,
    marginTop: 1,
  },
  qual: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  divider: { borderTopWidth: 1, marginVertical: 12 },
  meta: { flexDirection: "row", gap: 16, flexWrap: "wrap" },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  bookBtn: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  bookText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600" as const,
  },
});
