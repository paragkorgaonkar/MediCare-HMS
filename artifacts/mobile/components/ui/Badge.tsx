import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Colors } from "@/constants/colors";

type BadgeVariant = "pending" | "confirmed" | "cancelled" | "completed" | "primary" | "default";

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
}

export function Badge({ label, variant = "default" }: BadgeProps) {
  const style = getStyle(variant);
  return (
    <View style={[styles.badge, { backgroundColor: style.bg, borderColor: style.border }]}>
      <Text style={[styles.text, { color: style.text }]}>{label}</Text>
    </View>
  );
}

function getStyle(variant: BadgeVariant) {
  switch (variant) {
    case "pending":
      return Colors.status.pending;
    case "confirmed":
      return Colors.status.confirmed;
    case "cancelled":
      return Colors.status.cancelled;
    case "completed":
      return Colors.status.completed;
    case "primary":
      return { bg: Colors.primaryLight, text: Colors.primary, border: Colors.primaryLight };
    default:
      return { bg: "#F0F0F0", text: "#555", border: "#E0E0E0" };
  }
}

export function getStatusVariant(status: string): BadgeVariant {
  switch (status) {
    case "pending": return "pending";
    case "confirmed": return "confirmed";
    case "cancelled": return "cancelled";
    case "completed": return "completed";
    default: return "default";
  }
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 11,
    fontWeight: "600" as const,
    textTransform: "capitalize",
    fontFamily: "Inter_600SemiBold",
  },
});
