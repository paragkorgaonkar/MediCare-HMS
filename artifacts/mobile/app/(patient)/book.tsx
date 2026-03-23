import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DoctorCard } from "@/components/DoctorCard";
import { Button } from "@/components/ui/Button";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { Colors } from "@/constants/colors";
import { createAppointment, listDoctors } from "@workspace/api-client-react";

const TIME_SLOTS = [
  "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "02:00 PM", "02:30 PM",
  "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM",
];

export default function BookAppointmentScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const params = useLocalSearchParams<{ doctorId?: string }>();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<"doctor" | "datetime" | "confirm">(
    params.doctorId ? "datetime" : "doctor"
  );
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(
    params.doctorId ? parseInt(params.doctorId) : null
  );
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [reason, setReason] = useState("");

  const { data: doctors, isLoading } = useQuery({
    queryKey: ["doctors"],
    queryFn: () => listDoctors(),
  });

  const selectedDoctor = doctors?.find((d) => d.id === selectedDoctorId);

  const mutation = useMutation({
    mutationFn: () =>
      createAppointment({
        doctorId: selectedDoctorId!,
        appointmentDate: selectedDate,
        appointmentTime: selectedTime,
        reason: reason || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      Alert.alert(
        "Appointment Booked",
        "Your appointment has been scheduled successfully!",
        [{ text: "OK", onPress: () => router.push("/(patient)/appointments") }]
      );
    },
    onError: () => {
      Alert.alert("Error", "Failed to book appointment. Please try again.");
    },
  });

  const getMinDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0]!;
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <Pressable onPress={() => {
          if (step === "doctor") router.back();
          else if (step === "datetime") setStep("doctor");
          else setStep("datetime");
        }}>
          <Feather name="arrow-left" size={22} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {step === "doctor" ? "Choose Doctor" : step === "datetime" ? "Pick Date & Time" : "Confirm"}
        </Text>
        <View style={{ width: 22 }} />
      </View>

      <View style={styles.steps}>
        {[["doctor", "1"], ["datetime", "2"], ["confirm", "3"]].map(([s, n]) => (
          <React.Fragment key={s}>
            <View
              style={[
                styles.stepDot,
                {
                  backgroundColor:
                    step === s
                      ? Colors.primary
                      : ["datetime", "confirm"].includes(step) && s === "doctor"
                      ? Colors.success
                      : step === "confirm" && s === "datetime"
                      ? Colors.success
                      : theme.backgroundTertiary,
                },
              ]}
            >
              <Text style={styles.stepNum}>{n}</Text>
            </View>
            {s !== "confirm" && (
              <View style={[styles.stepLine, { backgroundColor: theme.backgroundTertiary }]} />
            )}
          </React.Fragment>
        ))}
      </View>

      {step === "doctor" && (
        <FlatList
          data={doctors ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 20 }]}
          ListHeaderComponent={
            isLoading ? null : (
              <Text style={[styles.stepLabel, { color: theme.textSecondary }]}>
                Select a doctor to book with
              </Text>
            )
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => { setSelectedDoctorId(item.id); setStep("datetime"); }}>
              <View style={[selectedDoctorId === item.id && styles.selected]}>
                <DoctorCard doctor={item} />
              </View>
            </Pressable>
          )}
          ListEmptyComponent={isLoading ? <SkeletonCard /> : null}
        />
      )}

      {step === "datetime" && selectedDoctor && (
        <ScrollView
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.stepLabel, { color: theme.textSecondary }]}>
            Dr. {selectedDoctor.name} — {selectedDoctor.specialization}
          </Text>

          <Text style={[styles.sectionTitle, { color: theme.text }]}>Select Date</Text>
          <TextInput
            style={[styles.dateInput, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: selectedDate ? Colors.primary : theme.border }]}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={theme.textTertiary}
            value={selectedDate}
            onChangeText={setSelectedDate}
          />
          <Text style={{ color: theme.textTertiary, fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 4, marginBottom: 16 }}>
            Earliest: {getMinDate()}
          </Text>

          <Text style={[styles.sectionTitle, { color: theme.text }]}>Select Time</Text>
          <View style={styles.timeGrid}>
            {TIME_SLOTS.map((t) => (
              <Pressable
                key={t}
                onPress={() => setSelectedTime(t)}
                style={[
                  styles.timeSlot,
                  {
                    backgroundColor: selectedTime === t ? Colors.primary : theme.backgroundSecondary,
                    borderColor: selectedTime === t ? Colors.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.timeSlotText,
                    { color: selectedTime === t ? "#fff" : theme.text },
                  ]}
                >
                  {t}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.sectionTitle, { color: theme.text }]}>Reason (optional)</Text>
          <TextInput
            style={[styles.reasonInput, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
            placeholder="Describe your symptoms or reason for visit..."
            placeholderTextColor={theme.textTertiary}
            value={reason}
            onChangeText={setReason}
            multiline
            numberOfLines={3}
          />

          <Button
            label="Continue"
            onPress={() => {
              if (!selectedDate || !selectedTime) {
                Alert.alert("Required", "Please select a date and time.");
                return;
              }
              setStep("confirm");
            }}
            fullWidth
            size="lg"
            style={{ marginTop: 20 }}
          />
        </ScrollView>
      )}

      {step === "confirm" && selectedDoctor && (
        <ScrollView
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
        >
          <Text style={[styles.stepLabel, { color: theme.textSecondary }]}>
            Review your appointment
          </Text>

          <View style={[styles.confirmCard, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
            {[
              { label: "Doctor", value: `Dr. ${selectedDoctor.name}` },
              { label: "Specialization", value: selectedDoctor.specialization },
              { label: "Date", value: selectedDate },
              { label: "Time", value: selectedTime },
              ...(reason ? [{ label: "Reason", value: reason }] : []),
            ].map((row, i, arr) => (
              <View
                key={row.label}
                style={[
                  styles.confirmRow,
                  { borderBottomWidth: i < arr.length - 1 ? 1 : 0, borderBottomColor: theme.border },
                ]}
              >
                <Text style={[styles.confirmLabel, { color: theme.textSecondary }]}>{row.label}</Text>
                <Text style={[styles.confirmValue, { color: theme.text }]}>{row.value}</Text>
              </View>
            ))}
          </View>

          <Button
            label="Confirm Booking"
            onPress={() => mutation.mutate()}
            loading={mutation.isPending}
            fullWidth
            size="lg"
            style={{ marginTop: 16 }}
          />

          <Button
            label="Go Back"
            onPress={() => setStep("datetime")}
            variant="ghost"
            fullWidth
            size="md"
            style={{ marginTop: 8 }}
          />
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const },
  steps: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    marginBottom: 16,
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNum: { color: "#fff", fontSize: 12, fontFamily: "Inter_700Bold", fontWeight: "700" as const },
  stepLine: { flex: 1, height: 2, marginHorizontal: 6 },
  list: { paddingHorizontal: 20 },
  stepLabel: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 16 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const, marginBottom: 10 },
  dateInput: {
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 14,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  timeSlot: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  timeSlotText: { fontSize: 13, fontFamily: "Inter_500Medium", fontWeight: "500" as const },
  reasonInput: {
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 14,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 90,
    textAlignVertical: "top",
  },
  selected: { borderRadius: 16, borderWidth: 2, borderColor: Colors.primary },
  confirmCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  confirmRow: { flexDirection: "row", justifyContent: "space-between", padding: 14, gap: 12 },
  confirmLabel: { fontSize: 13, fontFamily: "Inter_500Medium", fontWeight: "500" as const },
  confirmValue: { fontSize: 13, fontFamily: "Inter_600SemiBold", fontWeight: "600" as const, flex: 1, textAlign: "right" },
});
