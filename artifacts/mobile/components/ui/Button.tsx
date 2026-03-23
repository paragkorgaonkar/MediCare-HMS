import * as Haptics from "expo-haptics";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from "react-native";
import { Colors } from "@/constants/colors";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "outline";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  fullWidth?: boolean;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  style,
  fullWidth = false,
}: ButtonProps) {
  const handlePress = () => {
    if (disabled || loading) return;
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  const bgColor = getBgColor(variant);
  const textColor = getTextColor(variant);
  const borderColor = getBorderColor(variant);
  const padding = getPadding(size);
  const fontSize = getFontSize(size);

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bgColor,
          borderColor,
          borderWidth: variant === "outline" || variant === "ghost" ? 1.5 : 0,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
          paddingVertical: padding.v,
          paddingHorizontal: padding.h,
          alignSelf: fullWidth ? "stretch" : "flex-start",
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <Text style={[styles.label, { color: textColor, fontSize }]}>{label}</Text>
      )}
    </Pressable>
  );
}

function getBgColor(variant: ButtonVariant) {
  switch (variant) {
    case "primary": return Colors.primary;
    case "danger": return Colors.danger;
    case "secondary": return Colors.light.backgroundTertiary;
    case "outline": return "transparent";
    case "ghost": return "transparent";
  }
}

function getTextColor(variant: ButtonVariant) {
  switch (variant) {
    case "primary": return "#FFFFFF";
    case "danger": return "#FFFFFF";
    case "secondary": return Colors.light.text;
    case "outline": return Colors.primary;
    case "ghost": return Colors.primary;
  }
}

function getBorderColor(variant: ButtonVariant) {
  switch (variant) {
    case "outline": return Colors.primary;
    case "ghost": return "transparent";
    default: return "transparent";
  }
}

function getPadding(size: ButtonSize) {
  switch (size) {
    case "sm": return { v: 8, h: 16 };
    case "md": return { v: 14, h: 24 };
    case "lg": return { v: 18, h: 32 };
  }
}

function getFontSize(size: ButtonSize) {
  switch (size) {
    case "sm": return 13;
    case "md": return 15;
    case "lg": return 17;
  }
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600" as const,
  },
});
