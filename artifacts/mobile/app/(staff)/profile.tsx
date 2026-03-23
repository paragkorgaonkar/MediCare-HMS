import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Card } from "@/components/ui/Card";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";

export default function StaffProfileScreen() {
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const initials = user?.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) ?? "?";

  const roleColor = user?.role === "admin" ? Colors.warning : Colors.info;

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          await logout();
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

  const menuItems = [
    { icon: "bar-chart-2" as const, label: "Dashboard", action: () => router.push("/(staff)") },
    { icon: "calendar" as const, label: "All Appointments", action: () => router.push("/(staff)/appointments") },
    { icon: "users" as const, label: "Patient List", action: () => router.push("/(staff)/patients") },
    { icon: "shield" as const, label: "Privacy Policy", action: () => {} },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: topPad + 20, paddingBottom: insets.bottom + 100 },
      ]}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text style={[styles.title, { color: theme.text }]}>Profile</Text>

      <View style={styles.avatarSection}>
        <View style={[styles.avatar, { backgroundColor: roleColor + "20" }]}>
          <Text style={[styles.initials, { color: roleColor }]}>{initials}</Text>
        </View>
        <Text style={[styles.name, { color: theme.text }]}>{user?.name}</Text>
        <Text style={[styles.email, { color: theme.textSecondary }]}>{user?.email}</Text>
        <View style={[styles.roleBadge, { backgroundColor: roleColor + "18" }]}>
          <Text style={[styles.roleText, { color: roleColor }]}>
            {user?.role === "admin" ? "Administrator" : "Staff Member"}
          </Text>
        </View>
      </View>

      <Card style={styles.infoCard} padding={0}>
        {user?.phone && (
          <View style={[styles.infoRow, { borderBottomWidth: 1, borderBottomColor: theme.borderLight }]}>
            <Feather name="phone" size={16} color={theme.textTertiary} />
            <Text style={[styles.infoText, { color: theme.text }]}>{user.phone}</Text>
          </View>
        )}
        <View style={styles.infoRow}>
          <Feather name="mail" size={16} color={theme.textTertiary} />
          <Text style={[styles.infoText, { color: theme.text }]}>{user?.email}</Text>
        </View>
      </Card>

      <Card style={styles.menuCard} padding={0}>
        {menuItems.map((item, index) => (
          <Pressable
            key={item.label}
            onPress={item.action}
            style={({ pressed }) => [
              styles.menuItem,
              {
                borderBottomWidth: index < menuItems.length - 1 ? 1 : 0,
                borderBottomColor: theme.borderLight,
                backgroundColor: pressed ? theme.backgroundSecondary : "transparent",
              },
            ]}
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.primaryLight }]}>
              <Feather name={item.icon} size={15} color={Colors.primary} />
            </View>
            <Text style={[styles.menuLabel, { color: theme.text }]}>{item.label}</Text>
            <Feather name="chevron-right" size={16} color={theme.textTertiary} />
          </Pressable>
        ))}
      </Card>

      <Pressable
        onPress={handleLogout}
        style={({ pressed }) => [
          styles.logoutBtn,
          { backgroundColor: Colors.danger + "12", opacity: pressed ? 0.8 : 1 },
        ]}
      >
        <Feather name="log-out" size={18} color={Colors.danger} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20 },
  title: { fontSize: 24, fontFamily: "Inter_700Bold", fontWeight: "700" as const, marginBottom: 24 },
  avatarSection: { alignItems: "center", marginBottom: 28 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  initials: { fontSize: 28, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  name: { fontSize: 20, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  email: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: 2 },
  roleBadge: { marginTop: 8, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20 },
  roleText: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  infoCard: { marginBottom: 16 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  infoText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },
  menuCard: { marginBottom: 20 },
  menuItem: { flexDirection: "row", alignItems: "center", padding: 16, gap: 12 },
  menuIcon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  menuLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 16,
    borderRadius: 14,
  },
  logoutText: { color: Colors.danger, fontSize: 15, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
});
