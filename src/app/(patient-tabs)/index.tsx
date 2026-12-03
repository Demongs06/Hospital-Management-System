import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getUser } from "@/storage/authStorage";
import { getDoctors } from "@/services/doctorService";
import { getPatients } from "@/services/patientService";

const colors = { bg: "#F4F7F6", ink: "#183D3E", muted: "#718887", teal: "#008F83", mint: "#E2F2EE", white: "#FFFFFF", line: "#DCE7E4" };

export default function PatientDashboard() {
  const [user, setUser] = useState<any>(null);
  const [doctor, setDoctor] = useState<any>(null);
  const [admission, setAdmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([getUser(), getDoctors(), getPatients()]).then(([currentUser, doctors, patients]) => {
      if (!active) return;
      setUser(currentUser);
      setDoctor(doctors[0] || null);
      setAdmission(patients.find((item: any) => item.patientUserId === currentUser.patientUserId && item.status === "Admitted") || null);
    }).catch((error) => console.warn("Unable to load home:", error?.response?.status || "network error"))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));

  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening";
  const action = (icon: any, label: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ flex: 1, minHeight: 88, backgroundColor: colors.white, borderRadius: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 5, borderWidth: 1, borderColor: colors.line }}>
      <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center", marginBottom: 8 }}><Ionicons name={icon} size={20} color={colors.teal} /></View>
      <Text style={{ color: colors.ink, fontSize: 11, fontWeight: "700" }}>{label}</Text>
    </Pressable>
  );

  return <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 22, paddingTop: 18, paddingBottom: 34 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.teal, fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>HMS</Text>
          <Text style={{ color: colors.ink, fontSize: 25, lineHeight: 32, fontWeight: "700", marginTop: 8 }}>{greeting}, {user?.name?.split(" ")[0] || "there"}</Text>
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 3 }}>Your care, all in one place.</Text>
        </View>
        <Pressable onPress={() => router.push("/(patient-tabs)/profile")} accessibilityRole="button" accessibilityLabel="Open profile" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" }}><Ionicons name="person-outline" size={20} color={colors.ink} /></Pressable>
      </View>
      {loading ? <ActivityIndicator color={colors.teal} style={{ marginVertical: 30 }} /> : <>
        <Text style={{ color: colors.ink, fontSize: 18, fontWeight: "700", marginBottom: 11 }}>Recommended care</Text>
        <View style={{ backgroundColor: colors.ink, borderRadius: 19, padding: 17, marginBottom: 23 }}>
          <Text style={{ color: "#B9D9D3", fontSize: 10, fontWeight: "800", letterSpacing: 0.8 }}>YOUR CARE TEAM</Text>
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 11 }}>
            <View style={{ width: 48, height: 48, borderRadius: 15, backgroundColor: "#DDF1EB", alignItems: "center", justifyContent: "center" }}><Ionicons name="person" size={24} color={colors.teal} /></View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: colors.white, fontSize: 17, fontWeight: "700" }}>{doctor ? "Dr. " + doctor.name : "Find your specialist"}</Text>
              <Text style={{ color: "#C1D6D3", fontSize: 12, marginTop: 4 }}>{doctor?.specialization || doctor?.department || "Explore available doctors"}</Text>
            </View>
          </View>
          <Pressable onPress={() => router.push("/(patient-tabs)/find-care")} accessibilityRole="button" style={{ backgroundColor: "#DDF1EB", borderRadius: 11, minHeight: 40, paddingHorizontal: 13, marginTop: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ color: colors.ink, fontSize: 12, fontWeight: "700" }}>View specialists</Text><Ionicons name="arrow-forward" size={17} color={colors.ink} />
          </Pressable>
        </View>
        <Text style={{ color: colors.ink, fontSize: 18, fontWeight: "700", marginBottom: 11 }}>How can we help?</Text>
        <View style={{ flexDirection: "row", gap: 9, marginBottom: 23 }}>
          {action("search-outline", "Find care", () => router.push("/(patient-tabs)/find-care"))}
          {action("calendar-outline", "Visits", () => router.push("/(patient-tabs)/add-appointment"))}
          {action("folder-open-outline", "Records", () => router.push("/(patient-tabs)/records"))}
        </View>
        <Text style={{ color: colors.ink, fontSize: 18, fontWeight: "700", marginBottom: 11 }}>Your health hub</Text>
        <Pressable onPress={() => router.push("/(patient-tabs)/records")} accessibilityRole="button" style={{ backgroundColor: colors.white, borderRadius: 15, borderWidth: 1, borderColor: colors.line, padding: 14, flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
          <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" }}><Ionicons name="document-text-outline" size={19} color={colors.teal} /></View>
          <View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: colors.ink, fontSize: 13, fontWeight: "700" }}>Your records, connected</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>Completed visits and admission history</Text></View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
        {admission ? <Pressable onPress={() => router.push("/(patient-tabs)/records")} accessibilityRole="button" style={{ backgroundColor: colors.mint, borderRadius: 15, padding: 14, flexDirection: "row", alignItems: "center" }}>
          <Ionicons name="bed-outline" size={20} color={colors.teal} />
          <View style={{ flex: 1, marginLeft: 10 }}><Text style={{ color: colors.ink, fontSize: 13, fontWeight: "700" }}>Current admission</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>Room {admission.roomNo || "—"} · Dr. {admission.doctorName || "—"}</Text></View>
          <Ionicons name="chevron-forward" size={18} color={colors.teal} />
        </Pressable> : null}
      </>}
    </ScrollView>
  </View>;
}
