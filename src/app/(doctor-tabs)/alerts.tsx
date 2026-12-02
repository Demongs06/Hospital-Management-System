import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getAppointments } from "@/services/appointmentService";
import { getPatients } from "@/services/patientService";
import { getUser } from "@/storage/authStorage";

const colors = { bg: "#F4F7F6", ink: "#183D3E", muted: "#718887", teal: "#008F83", mint: "#E2F2EE", white: "#FFFFFF", line: "#DCE7E4" };

export default function DoctorAlertsScreen() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([getUser(), getAppointments(), getPatients()]).then(([user, appointments, patients]) => {
      if (!active) return;
      const mine = appointments.filter((item: any) => item.doctorId === user.doctorId);
      const next = mine.filter((item: any) => item.status === "Scheduled" && new Date(item.date + "T" + item.time + ":00+05:30").getTime() >= Date.now()).sort((a: any, b: any) => new Date(a.date + "T" + a.time + ":00+05:30").getTime() - new Date(b.date + "T" + b.time + ":00+05:30").getTime());
      const admitted = patients.filter((item: any) => item.doctorId === user.doctorId && item.status === "Admitted");
      setAlerts([
        ...next.map((item: any) => ({ id: "appointment-" + item.id, title: "Upcoming appointment", body: item.patient + " · " + item.date + " at " + item.time, action: "Open schedule", route: "/(doctor-tabs)/schedule", icon: "calendar-outline" })),
        ...admitted.map((item: any) => ({ id: "admission-" + item.id, title: "Patient currently admitted", body: item.name + " · Room " + item.roomNo + (item.bedNo ? " · Bed " + item.bedNo : ""), action: "Open patient records", route: "/(doctor-tabs)/patients", icon: "bed-outline" }))
      ]);
    }).catch((error) => console.warn("Unable to load alerts:", error?.response?.status || "network error")).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []), []);
  return <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingTop: 22, paddingBottom: 35 }}>
      <Text style={{ color: colors.teal, fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>HMS · CLINICIAN</Text>
      <Text style={{ color: colors.ink, fontSize: 29, fontWeight: "700", marginTop: 9 }}>Alerts</Text>
      <Text style={{ color: colors.muted, fontSize: 14, marginTop: 5, marginBottom: 22 }}>Stay on top of what matters.</Text>
      <View style={{ backgroundColor: colors.white, borderRadius: 15, borderWidth: 1, borderColor: colors.line, padding: 14, flexDirection: "row", alignItems: "center", marginBottom: 20 }}>
        <Ionicons name="notifications-outline" size={20} color={colors.teal} />
        <Text style={{ color: colors.ink, fontWeight: "700", marginLeft: 10, flex: 1 }}>Current care updates</Text>
        <Text style={{ color: colors.muted, fontSize: 11 }}>{alerts.length} items</Text>
      </View>
      <Text style={{ color: colors.ink, fontSize: 19, fontWeight: "700", marginBottom: 13 }}>Your updates</Text>
      {loading ? <ActivityIndicator color={colors.teal} style={{ marginTop: 30 }} /> : alerts.length === 0 ? <View style={{ backgroundColor: colors.white, borderRadius: 18, padding: 24, alignItems: "center" }}><Ionicons name="checkmark-circle-outline" size={34} color={colors.teal} /><Text style={{ color: colors.ink, fontWeight: "700", marginTop: 10 }}>You are all caught up</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 5, textAlign: "center" }}>New scheduled visits and active admissions will appear here.</Text></View> : alerts.map((item) => <View key={item.id} style={{ backgroundColor: colors.white, borderRadius: 17, borderWidth: 1, borderColor: colors.line, padding: 15, marginBottom: 11 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
          <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" }}><Ionicons name={item.icon} size={18} color={colors.teal} /></View>
          <View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: colors.ink, fontSize: 14, fontWeight: "700" }}>{item.title}</Text><Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 }}>{item.body}</Text></View>
        </View>
        <Pressable onPress={() => item.id.startsWith("appointment-") ? router.push("/(doctor-tabs)/schedule") : router.push("/(doctor-tabs)/patients")} accessibilityRole="button" style={{ marginTop: 14, flexDirection: "row", justifyContent: "flex-end", alignItems: "center" }}><Text style={{ color: colors.teal, fontSize: 12, fontWeight: "700" }}>{item.action}</Text><Ionicons name="arrow-forward" size={16} color={colors.teal} style={{ marginLeft: 6 }} /></Pressable>
      </View>)}
    </ScrollView>
  </View>;
}
