import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getAppointments } from "@/services/appointmentService";
import { getUser } from "@/storage/authStorage";

const colors = { bg: "#F4F7F6", ink: "#183D3E", muted: "#718887", teal: "#008F83", mint: "#E2F2EE", white: "#FFFFFF", line: "#DCE7E4" };
const dateKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(date);
const dateTime = (item: any) => new Date(item.date + "T" + item.time + ":00+05:30").getTime();

export default function DoctorDashboard() {
  const [user, setUser] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([getUser(), getAppointments()]).then(([currentUser, data]) => {
      if (!active) return;
      setUser(currentUser);
      setAppointments(data.filter((item: any) => item.doctorId === currentUser.doctorId).sort((a: any, b: any) => dateTime(a) - dateTime(b)));
    }).catch((error) => console.warn("Unable to load doctor dashboard:", error?.response?.status || "network error")).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));

  const today = dateKey(new Date());
  const todayVisits = appointments.filter((item) => item.date === today);
  const completed = todayVisits.filter((item) => item.status === "Completed").length;
  const open = todayVisits.filter((item) => item.status === "Scheduled" && dateTime(item) >= Date.now()).length;
  const next = appointments.find((item) => item.status === "Scheduled" && dateTime(item) >= Date.now());
  const upcoming = appointments.filter((item) => item.status === "Scheduled" && dateTime(item) >= Date.now()).slice(0, 3);

  return <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingTop: 22, paddingBottom: 35 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
        <Pressable onPress={() => router.push("/(doctor-tabs)/profile")} accessibilityRole="button" accessibilityLabel="Open doctor profile" style={{ flex: 1 }}>
          <Text style={{ color: colors.teal, fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>HMS · CLINICIAN</Text>
          <Text style={{ color: colors.ink, fontSize: 27, fontWeight: "700", marginTop: 9 }}>Good morning, Dr. {user?.name?.split(" ")[0] || "Doctor"}</Text>
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 5 }}>Your care overview for today.</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/(doctor-tabs)/alerts")} accessibilityRole="button" accessibilityLabel="Open alerts" style={{ width: 44, height: 44, borderRadius: 15, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" }}><Ionicons name="notifications-outline" size={21} color={colors.ink} /></Pressable>
      </View>
      {loading ? <ActivityIndicator color={colors.teal} style={{ marginTop: 40 }} /> : <>
        <View style={{ flexDirection: "row", gap: 9, marginBottom: 21 }}>
          {[{ label: "Visits today", value: todayVisits.length, icon: "calendar-outline" }, { label: "Completed", value: completed, icon: "checkmark-circle-outline" }, { label: "Open tasks", value: open, icon: "time-outline" }].map((item) => <View key={item.label} style={{ flex: 1, minHeight: 82, borderRadius: 15, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, padding: 12 }}>
            <Ionicons name={item.icon as any} size={18} color={colors.teal} />
            <Text style={{ color: colors.ink, fontSize: 23, fontWeight: "700", marginTop: 6 }}>{item.value}</Text>
            <Text style={{ color: colors.muted, fontSize: 10, marginTop: 2 }}>{item.label}</Text>
          </View>)}
        </View>
        <Text style={{ color: colors.ink, fontSize: 19, fontWeight: "700", marginBottom: 12 }}>Next patient</Text>
        {next ? <View style={{ backgroundColor: colors.ink, borderRadius: 19, padding: 18, marginBottom: 23 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: "#B9D9D3", fontSize: 10, fontWeight: "800", letterSpacing: 0.7 }}>UPCOMING VISIT</Text><View style={{ backgroundColor: "#DDF1EB", borderRadius: 16, paddingHorizontal: 9, paddingVertical: 5 }}><Text style={{ color: colors.ink, fontSize: 10, fontWeight: "700" }}>{next.status}</Text></View></View>
          <Text style={{ color: colors.white, fontSize: 22, fontWeight: "700", marginTop: 12 }}>{next.patient}</Text>
          <Text style={{ color: "#C1D6D3", fontSize: 12, marginTop: 6 }}>{next.date} · {next.time}</Text>
          <Pressable onPress={() => router.push("/(doctor-tabs)/schedule")} accessibilityRole="button" style={{ backgroundColor: "#DDF1EB", borderRadius: 11, paddingVertical: 11, paddingHorizontal: 13, marginTop: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><Text style={{ color: colors.ink, fontWeight: "700", fontSize: 12 }}>Open schedule</Text><Ionicons name="arrow-forward" size={17} color={colors.ink} /></Pressable>
        </View> : <View style={{ backgroundColor: colors.white, borderRadius: 17, padding: 20, marginBottom: 23 }}><Text style={{ color: colors.ink, fontWeight: "700" }}>No upcoming visits</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 5 }}>Your next scheduled patient will appear here.</Text></View>}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}><Text style={{ color: colors.ink, fontSize: 19, fontWeight: "700" }}>Upcoming visits</Text><Pressable onPress={() => router.push("/(doctor-tabs)/schedule")}><Text style={{ color: colors.teal, fontSize: 11, fontWeight: "700" }}>View all</Text></Pressable></View>
        {upcoming.length === 0 ? <View style={{ backgroundColor: colors.white, borderRadius: 16, padding: 18 }}><Text style={{ color: colors.muted, fontSize: 12 }}>No scheduled visits to display.</Text></View> : upcoming.map((item) => <View key={item.id} style={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 15, padding: 14, marginBottom: 9, flexDirection: "row", alignItems: "center" }}>
          <View style={{ width: 52, alignItems: "center" }}><Text style={{ color: colors.teal, fontSize: 12, fontWeight: "800" }}>{item.time}</Text></View>
          <View style={{ width: 1, height: 38, backgroundColor: colors.line, marginHorizontal: 12 }} />
          <View style={{ flex: 1 }}><Text style={{ color: colors.ink, fontSize: 14, fontWeight: "700" }}>{item.patient}</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{item.date}</Text></View>
          <Ionicons name="chevron-forward" size={17} color={colors.muted} />
        </View>)}
        <Pressable onPress={() => router.push("/(doctor-tabs)/patients")} accessibilityRole="button" style={{ backgroundColor: colors.mint, borderRadius: 15, padding: 15, marginTop: 14, flexDirection: "row", alignItems: "center" }}><Ionicons name="document-text-outline" size={21} color={colors.teal} /><View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: colors.ink, fontSize: 13, fontWeight: "700" }}>Patient records</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>Review your assigned patient information</Text></View><Ionicons name="chevron-forward" size={18} color={colors.teal} /></Pressable>
      </>}
    </ScrollView>
  </View>;
}
