import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import React, { useState, useMemo } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Card } from "@/components/ui/Card";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { Colors } from "@/constants/colors";
import { listPatients } from "@workspace/api-client-react";

export default function StaffPatientsScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const router = useRouter();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const [search, setSearch] = useState("");

  const { data: patients, isLoading, refetch } = useQuery({
    queryKey: ["patients"],
    queryFn: () => listPatients(),
  });

  const filtered = useMemo(() => {
    if (!search.trim()) return patients ?? [];
    const q = search.toLowerCase();
    return (patients ?? []).filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.email?.toLowerCase().includes(q) ||
        p.phone?.toLowerCase().includes(q)
    );
  }, [patients, search]);

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20 }]}>
        <Text style={[styles.title, { color: theme.text }]}>Patients</Text>
        <Text style={[styles.count, { color: theme.textSecondary }]}>
          {patients?.length ?? 0} total
        </Text>
      </View>

      <View style={[styles.searchWrap, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
        <Feather name="search" size={17} color={theme.textTertiary} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="Search patients..."
          placeholderTextColor={theme.textTertiary}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")}>
            <Feather name="x" size={16} color={theme.textTertiary} />
          </Pressable>
        )}
      </View>

      {isLoading ? (
        <View style={styles.list}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
          refreshing={isLoading}
          onRefresh={refetch}
          renderItem={({ item }) => {
            const initials = item.name
              ?.split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase()
              .slice(0, 2) ?? "?";

            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push(`/(staff)/patient-detail?id=${item.id}`)}
              >
                <Card style={styles.patientCard} padding={14}>
                  <View style={styles.row}>
                    <View style={[styles.avatar, { backgroundColor: Colors.primaryLight }]}>
                      <Text style={[styles.initials, { color: Colors.primary }]}>{initials}</Text>
                    </View>
                    <View style={styles.info}>
                      <Text style={[styles.name, { color: theme.text }]}>{item.name}</Text>
                      <Text style={[styles.email, { color: theme.textSecondary }]} numberOfLines={1}>
                        {item.email}
                      </Text>
                      {item.phone && (
                        <Text style={[styles.phone, { color: theme.textTertiary }]}>{item.phone}</Text>
                      )}
                    </View>
                    <View style={styles.rowEnd}>
                      {item.bloodType && (
                        <View style={[styles.bloodBadge, { backgroundColor: Colors.danger + "15" }]}>
                          <Text style={[styles.bloodText, { color: Colors.danger }]}>{item.bloodType}</Text>
                        </View>
                      )}
                      <Feather name="chevron-right" size={16} color={theme.textTertiary} />
                    </View>
                  </View>
                  {item.dateOfBirth && (
                    <View style={[styles.meta, { borderTopColor: theme.borderLight }]}>
                      <Feather name="calendar" size={12} color={theme.textTertiary} />
                      <Text style={[styles.metaText, { color: theme.textTertiary }]}>
                        DOB: {new Date(item.dateOfBirth + "T00:00:00").toLocaleDateString("en-US")}
                      </Text>
                      {item.gender && (
                        <>
                          <View style={styles.dot} />
                          <Text style={[styles.metaText, { color: theme.textTertiary }]}>
                            {item.gender.charAt(0).toUpperCase() + item.gender.slice(1)}
                          </Text>
                        </>
                      )}
                    </View>
                  )}
                </Card>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="users" size={36} color={theme.textTertiary} />
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {search ? "No patients match your search." : "No patients registered yet."}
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
  header: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: { fontSize: 24, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  count: { fontSize: 14, fontFamily: "Inter_400Regular" },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  list: { paddingHorizontal: 20 },
  patientCard: { marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: { fontSize: 15, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  info: { flex: 1 },
  name: { fontSize: 15, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  email: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  phone: { fontSize: 12, fontFamily: "Inter_400Regular" },
  rowEnd: { flexDirection: "row", alignItems: "center", gap: 6 },
  bloodBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  bloodText: { fontSize: 12, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: "#ccc" },
  empty: { margin: 20, padding: 40, borderRadius: 20, alignItems: "center", gap: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
