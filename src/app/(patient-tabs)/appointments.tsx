import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getAppointments } from "@/services/appointmentService";
import { getUser } from "@/storage/authStorage";

const colors = { bg: "#F4F7F6", ink: "#183D3E", muted: "#718887", teal: "#008F83", white: "#FFFFFF", line: "#DCE7E4" };
const formatDate = (value: string) => { const date = new Date(value + "T00:00:00"); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }); };

export default function PatientVisitsScreen() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([getUser(), getAppointments()]).then(([user, data]) => {
      if (active) setAppointments(data.filter((item: any) => item.patientUserId === user.patientUserId && item.status === "Scheduled").sort((a: any, b: any) => new Date(b.date + "T" + b.time + ":00+05:30").getTime() - new Date(a.date + "T" + a.time + ":00+05:30").getTime()));
    }).catch((error) => console.warn("Unable to load visits:", error?.response?.status || "network error")).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));
  return <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingTop: 22, paddingBottom: 35 }}>
      <Text style={{ color: colors.teal, fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>HMS</Text>
      <Text style={{ color: colors.ink, fontSize: 29, fontWeight: "700", marginTop: 9 }}>Upcoming visits</Text>
      <Text style={{ color: colors.muted, fontSize: 14, marginTop: 5, marginBottom: 22 }}>Your upcoming and pending appointments.</Text>
      {loading ? <ActivityIndicator color={colors.teal} style={{ marginTop: 30 }} /> : appointments.length === 0 ? <View style={{ backgroundColor: colors.white, borderRadius: 18, padding: 25, alignItems: "center" }}><Ionicons name="calendar-outline" size={32} color={colors.muted} /><Text style={{ color: colors.ink, fontWeight: "700", marginTop: 10 }}>No upcoming visits</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 5, textAlign: "center" }}>Book a visit and your upcoming appointment will appear here.</Text></View> : appointments.map((item) => {
        const active = item.status === "Scheduled";
        const tone = active ? colors.teal : item.status === "Completed" ? "#39866C" : "#B66B68";
        return <View key={item.id} style={{ backgroundColor: colors.white, borderRadius: 17, borderWidth: 1, borderColor: colors.line, padding: 16, marginBottom: 12 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: colors.ink, fontSize: 16, fontWeight: "700", flex: 1 }}>Dr. {item.doctor}</Text>
            <View style={{ backgroundColor: active ? "#E2F2EE" : item.status === "Completed" ? "#E8F3EC" : "#F8ECEB", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 }}><Text style={{ color: tone, fontSize: 10, fontWeight: "700" }}>{item.status}</Text></View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 12 }}><Ionicons name="calendar-outline" size={15} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12, marginLeft: 7 }}>{formatDate(item.date)}</Text><Ionicons name="time-outline" size={15} color={colors.muted} style={{ marginLeft: 16 }} /><Text style={{ color: colors.muted, fontSize: 12, marginLeft: 6 }}>{item.time}</Text></View>
        </View>;
      })}
    </ScrollView>
  </View>;
}
