import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import React from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Card } from "@/components/ui/Card";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { Colors } from "@/constants/colors";
import { customFetch, listMedicalRecords } from "@workspace/api-client-react";
import type { Patient } from "@workspace/api-client-react";

export default function PatientRecordsScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const { data: myPatient } = useQuery({
    queryKey: ["patients", "me"],
    queryFn: () => customFetch<Patient>("/api/patients/me"),
    retry: false,
  });

  const { data: records, isLoading } = useQuery({
    queryKey: ["medical-records", myPatient?.id],
    queryFn: () =>
      myPatient
        ? listMedicalRecords({ patientId: myPatient.id })
        : Promise.resolve([]),
    enabled: myPatient !== undefined,
  });

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 20 }]}>
        <Text style={[styles.title, { color: theme.text }]}>Medical Records</Text>
      </View>

      {isLoading ? (
        <View style={styles.list}>
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : (
        <FlatList
          data={records ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 100 },
          ]}
          renderItem={({ item }) => (
            <Card style={styles.recordCard} padding={16}>
              <View style={styles.recordHeader}>
                <View style={[styles.iconWrap, { backgroundColor: Colors.primaryLight }]}>
                  <Feather name="file-text" size={18} color={Colors.primary} />
                </View>
                <View style={styles.recordMeta}>
                  <Text style={[styles.recordDate, { color: theme.text }]}>
                    {new Date(item.recordDate + "T00:00:00").toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </Text>
                  {item.doctorName && (
                    <Text style={[styles.doctorName, { color: theme.textSecondary }]}>
                      Dr. {item.doctorName}
                    </Text>
                  )}
                </View>
              </View>

              <View style={[styles.divider, { borderColor: theme.borderLight }]} />

              <View style={styles.field}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Diagnosis</Text>
                <Text style={[styles.fieldValue, { color: theme.text }]}>{item.diagnosis}</Text>
              </View>

              {item.prescription && (
                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Prescription</Text>
                  <Text style={[styles.fieldValue, { color: theme.text }]}>{item.prescription}</Text>
                </View>
              )}

              {item.notes && (
                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Notes</Text>
                  <Text style={[styles.fieldValue, { color: theme.textSecondary }]}>{item.notes}</Text>
                </View>
              )}
            </Card>
          )}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="file-text" size={40} color={theme.textTertiary} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>No Records Yet</Text>
              <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                Your medical records will appear here after your appointments.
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
  list: { paddingHorizontal: 20 },
  recordCard: { marginBottom: 12 },
  recordHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  recordMeta: { flex: 1 },
  recordDate: { fontSize: 14, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  doctorName: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  divider: { borderTopWidth: 1, marginVertical: 12 },
  field: { marginBottom: 10 },
  fieldLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600" as const,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  fieldValue: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  empty: { margin: 20, padding: 40, borderRadius: 20, alignItems: "center", gap: 8 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold", fontWeight: "700" as const, marginTop: 8 },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
