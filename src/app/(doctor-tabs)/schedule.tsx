import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getAppointments, updateAppointment } from "@/services/appointmentService";
import { getUser } from "@/storage/authStorage";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import { showError, showSuccess } from "@/services/toastService";

const colors = { bg: "#F4F7F6", ink: "#183D3E", muted: "#718887", teal: "#008F83", mint: "#E2F2EE", white: "#FFFFFF", line: "#DCE7E4" };
const keyFor = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(date);
const timeFor = (item: any) => new Date(item.date + "T" + item.time + ":00+05:30").getTime();
const currentTime = () => Date.now();
const days = Array.from({ length: 5 }, (_, index) => { const date = new Date(Date.now() + index * 86400000); return { key: keyFor(date), day: new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short" }).format(date), number: new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric" }).format(date) }; });

export default function Schedule() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState(keyFor(new Date()));
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [dialogType, setDialogType] = useState<"complete" | "cancel" | null>(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadAppointments = useCallback(async () => {
    const user = await getUser();
    const data = await getAppointments();
    setAppointments(data.filter((item: any) => item.doctorId === user.doctorId).sort((a: any, b: any) => timeFor(a) - timeFor(b)));
  }, []);

  useFocusEffect(useCallback(() => {
    let active = true;
    loadAppointments().catch((error) => console.warn("Unable to load schedule:", error?.response?.status || "network error")).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadAppointments]));

  const selected = useMemo(() => appointments.filter((item) => item.date === selectedDate), [appointments, selectedDate]);
  const completed = selected.filter((item) => item.status === "Completed").length;
  const upcoming = selected.filter((item) => item.status === "Scheduled" && timeFor(item) >= currentTime()).length;

  function openAction(item: any, type: "complete" | "cancel") {
    if (type === "complete" && timeFor(item) > currentTime()) { showError("You can complete an appointment only after its scheduled time."); return; }
    if (type === "cancel" && (timeFor(item) - currentTime()) / 3600000 < 3) { showError("Appointments cannot be cancelled within 3 hours."); return; }
    setSelectedAppointment(item);
    setDialogType(type);
    setDialogVisible(true);
  }

  async function finishAppointment() {
    if (!selectedAppointment) return;
    try {
      await updateAppointment(selectedAppointment.id, { ...selectedAppointment, status: "Completed" });
      showSuccess("Appointment completed successfully.");
      await loadAppointments();
    } catch (error: any) {
      showError(error?.response?.data?.message || "Failed to complete appointment.");
    } finally { setDialogVisible(false); setSelectedAppointment(null); setDialogType(null); }
  }

  async function cancelAppointment() {
    if (!selectedAppointment) return;
    try {
      await updateAppointment(selectedAppointment.id, { ...selectedAppointment, status: "Cancelled" });
      showSuccess("Appointment cancelled successfully.");
      await loadAppointments();
    } catch (error: any) {
      showError(error?.response?.data?.message || "Failed to cancel appointment.");
    } finally { setDialogVisible(false); setSelectedAppointment(null); setDialogType(null); }
  }

  return <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingTop: 22, paddingBottom: 35 }}>
      <Text style={{ color: colors.teal, fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>HMS · CLINICIAN</Text>
      <Text style={{ color: colors.ink, fontSize: 29, fontWeight: "700", marginTop: 9 }}>Schedule</Text>
      <Text style={{ color: colors.muted, fontSize: 14, marginTop: 5, marginBottom: 20 }}>Your day, thoughtfully organized.</Text>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}><Text style={{ color: colors.ink, fontSize: 15, fontWeight: "700" }}>{new Date(selectedDate + "T00:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</Text><Pressable onPress={() => setSelectedDate(keyFor(new Date()))}><Text style={{ color: colors.teal, fontSize: 11, fontWeight: "700" }}>Today</Text></Pressable></View>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 17 }}>
        {days.map((day) => <Pressable key={day.key} onPress={() => setSelectedDate(day.key)} accessibilityRole="button" accessibilityState={{ selected: selectedDate === day.key }} style={{ flex: 1, borderRadius: 13, paddingVertical: 10, alignItems: "center", backgroundColor: selectedDate === day.key ? colors.ink : colors.white, borderWidth: 1, borderColor: selectedDate === day.key ? colors.ink : colors.line }}><Text style={{ color: selectedDate === day.key ? "#C1D6D3" : colors.muted, fontSize: 10 }}>{day.day}</Text><Text style={{ color: selectedDate === day.key ? colors.white : colors.ink, fontSize: 19, fontWeight: "700", marginTop: 5 }}>{day.number}</Text></Pressable>)}
      </View>
      <View style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 13, padding: 13, flexDirection: "row", justifyContent: "space-between", marginBottom: 21 }}>
        <Text style={{ color: colors.ink, fontSize: 11, fontWeight: "700" }}>{selected.length} appointments</Text><Text style={{ color: "#39866C", fontSize: 11, fontWeight: "700" }}>{completed} completed</Text><Text style={{ color: colors.teal, fontSize: 11, fontWeight: "700" }}>{upcoming} upcoming</Text>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}><Text style={{ color: colors.ink, fontSize: 19, fontWeight: "700" }}>Upcoming appointments</Text><Text style={{ color: colors.muted, fontSize: 11 }}>Day view</Text></View>
      {loading ? <ActivityIndicator color={colors.teal} style={{ marginTop: 30 }} /> : selected.length === 0 ? <View style={{ backgroundColor: colors.white, borderRadius: 16, padding: 22, alignItems: "center" }}><Ionicons name="calendar-outline" size={30} color={colors.muted} /><Text style={{ color: colors.ink, fontWeight: "700", marginTop: 10 }}>No visits on this day</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 5 }}>Choose another date to view your schedule.</Text></View> : selected.map((item) => <View key={item.id} style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 15, padding: 14, marginBottom: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={{ width: 56 }}><Text style={{ color: colors.teal, fontSize: 12, fontWeight: "800" }}>{item.time}</Text></View>
          <View style={{ width: 1, height: 50, backgroundColor: colors.line, marginHorizontal: 12 }} />
          <View style={{ flex: 1 }}><Text style={{ color: colors.ink, fontSize: 14, fontWeight: "700" }}>{item.patient}</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{item.visitType || "In person"} · {item.status === "Admitted" ? "Patient admitted" : item.status}</Text></View>
          <Text style={{ color: item.status === "Scheduled" ? colors.teal : colors.muted, fontSize: 10, fontWeight: "700" }}>{item.status}</Text>
        </View>
        {item.status === "Scheduled" ? <View style={{ flexDirection: "row", gap: 9, marginTop: 14 }}>
          <Pressable onPress={() => openAction(item, "complete")} accessibilityRole="button" style={{ flex: 1, backgroundColor: colors.mint, borderRadius: 10, paddingVertical: 10, alignItems: "center" }}><Text style={{ color: colors.ink, fontSize: 11, fontWeight: "700" }}>Complete / Admit</Text></Pressable>
          <Pressable onPress={() => openAction(item, "cancel")} accessibilityRole="button" style={{ flex: 1, backgroundColor: "#F8ECEB", borderRadius: 10, paddingVertical: 10, alignItems: "center" }}><Text style={{ color: "#B66B68", fontSize: 11, fontWeight: "700" }}>Cancel</Text></Pressable>
        </View> : null}
      </View>)}
    </ScrollView>
    <ConfirmationDialog visible={dialogVisible} title={dialogType === "cancel" ? "Cancel appointment" : "Appointment finished"} message={dialogType === "cancel" ? "Are you sure you want to cancel this appointment?" : "Would you like to admit this patient? Choose No to mark the visit completed."} confirmText={dialogType === "cancel" ? "Cancel visit" : "Admit patient"} confirmColor={dialogType === "cancel" ? "#B66B68" : colors.teal} onCancel={() => { if (dialogType === "complete") finishAppointment(); else { setDialogVisible(false); setSelectedAppointment(null); setDialogType(null); } }} onConfirm={() => { if (dialogType === "cancel") cancelAppointment(); else if (selectedAppointment) { const appointment = selectedAppointment; setDialogVisible(false); setSelectedAppointment(null); setDialogType(null); router.push({ pathname: "/admit-patient", params: { appointment: JSON.stringify(appointment) } }); } }} />
  </View>;
}
