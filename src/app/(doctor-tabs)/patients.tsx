import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getPatients } from "@/services/patientService";
import { getAppointments } from "@/services/appointmentService";
import { getUser } from "@/storage/authStorage";

const colors = { bg: "#F4F7F6", ink: "#183D3E", muted: "#718887", teal: "#008F83", mint: "#E2F2EE", white: "#FFFFFF", line: "#DCE7E4" };

export default function DoctorRecordsScreen() {
  const [patients, setPatients] = useState<any[]>([]);
  const [visits, setVisits] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All records");
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([getUser(), getPatients(), getAppointments()]).then(([user, data, appointments]) => {
      if (active) {
        setPatients(data.filter((item: any) => item.doctorId === user.doctorId).sort((a: any, b: any) => (a.status === "Admitted" ? -1 : 1) - (b.status === "Admitted" ? -1 : 1)));
        setVisits(appointments.filter((item: any) => item.doctorId === user.doctorId && item.status !== "Scheduled").sort((a: any, b: any) => new Date(b.date + "T" + b.time + ":00+05:30").getTime() - new Date(a.date + "T" + a.time + ":00+05:30").getTime()));
      }
    }).catch((error) => console.warn("Unable to load patient records:", error?.response?.status || "network error")).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));

  const filtered = useMemo(() => patients.filter((patient) => {
    const matchesStatus = filter === "All records" || (filter === "Admitted" ? patient.status === "Admitted" : patient.status !== "Admitted");
    const term = query.trim().toLowerCase();
    const matchesSearch = !term || [patient.name, patient.id, patient.email].some((value) => String(value || "").toLowerCase().includes(term));
    return matchesStatus && matchesSearch;
  }), [patients, filter, query]);

  return <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingTop: 22, paddingBottom: 35 }}>
      <Text style={{ color: colors.teal, fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>HMS · CLINICIAN</Text>
      <Text style={{ color: colors.ink, fontSize: 29, fontWeight: "700", marginTop: 9 }}>Records</Text>
      <Text style={{ color: colors.muted, fontSize: 14, marginTop: 5, marginBottom: 20 }}>Patient information, connected.</Text>
      <View style={{ height: 48, borderRadius: 13, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, flexDirection: "row", alignItems: "center", paddingHorizontal: 14 }}>
        <Ionicons name="search-outline" size={19} color={colors.muted} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search patient name or ID" placeholderTextColor="#91A3A0" style={{ flex: 1, marginLeft: 10, color: colors.ink, fontSize: 13 }} accessibilityLabel="Search patient records" />
      </View>
      <View style={{ flexDirection: "row", backgroundColor: "#E9F0ED", borderRadius: 13, padding: 4, marginTop: 15, marginBottom: 18 }}>
        {["All records", "Admitted", "Past"].map((item) => <Pressable key={item} onPress={() => setFilter(item)} accessibilityRole="button" accessibilityState={{ selected: filter === item }} style={{ flex: 1, paddingVertical: 9, borderRadius: 10, backgroundColor: filter === item ? colors.white : "transparent", alignItems: "center" }}><Text style={{ color: filter === item ? colors.ink : colors.muted, fontSize: 11, fontWeight: "700" }}>{item}</Text></Pressable>)}
      </View>
      <View style={{ backgroundColor: colors.mint, borderRadius: 15, padding: 14, marginBottom: 18 }}>
        <Text style={{ color: colors.ink, fontWeight: "700", fontSize: 14 }}>Your patient records</Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{patients.length} patient {patients.length === 1 ? "record" : "records"} assigned to you</Text>
      </View>
      {loading ? <ActivityIndicator color={colors.teal} style={{ marginTop: 25 }} /> : filtered.length === 0 ? <View style={{ backgroundColor: colors.white, borderRadius: 17, padding: 24, alignItems: "center" }}><Ionicons name="folder-open-outline" size={32} color={colors.muted} /><Text style={{ color: colors.ink, fontWeight: "700", marginTop: 10 }}>No records found</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 5 }}>Try a different search or filter.</Text></View> : filtered.map((patient) => <Pressable key={patient.id} onPress={() => router.push({ pathname: "/patient-details", params: { id: String(patient.id) } })} accessibilityRole="button" style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 15, marginBottom: 11 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" }}><Ionicons name="person-outline" size={20} color={colors.teal} /></View>
          <View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: colors.ink, fontSize: 15, fontWeight: "700" }}>{patient.name}</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{patient.id}</Text></View>
          <View style={{ backgroundColor: patient.status === "Admitted" ? colors.mint : "#EEF1F0", borderRadius: 18, paddingHorizontal: 9, paddingVertical: 6 }}><Text style={{ color: patient.status === "Admitted" ? colors.teal : colors.muted, fontSize: 10, fontWeight: "700" }}>{patient.status || "Record"}</Text></View>
        </View>
        <View style={{ flexDirection: "row", marginTop: 13 }}>
          <Text style={{ color: colors.muted, fontSize: 11, flex: 1 }}>Blood group: {patient.bloodGroup || "—"}</Text>
          <Text style={{ color: colors.muted, fontSize: 11 }}>Room: {patient.roomNo || "—"}</Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginTop: 13 }}><Text style={{ color: colors.teal, fontSize: 11, fontWeight: "700" }}>Open patient chart</Text><Ionicons name="chevron-forward" size={16} color={colors.teal} style={{ marginLeft: 5 }} /></View>
      </Pressable>)}
      <Text style={{ color: colors.ink, fontSize: 19, fontWeight: "700", marginTop: 18, marginBottom: 12 }}>Appointment history</Text>
      {visits.length === 0 ? <View style={{ backgroundColor: colors.white, borderRadius: 16, padding: 17 }}><Text style={{ color: colors.muted, fontSize: 12 }}>No completed or cancelled visit history yet.</Text></View> : visits.map((visit) => <View key={visit.id} style={{ backgroundColor: colors.white, borderRadius: 15, borderWidth: 1, borderColor: colors.line, padding: 14, marginBottom: 9 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><Text style={{ color: colors.ink, fontSize: 13, fontWeight: "700" }}>{visit.patient}</Text><Text style={{ color: visit.status === "Cancelled" ? "#B66B68" : colors.teal, fontSize: 10, fontWeight: "700" }}>{visit.status}</Text></View>
        <Text style={{ color: colors.muted, fontSize: 11, marginTop: 5 }}>{visit.date} · {visit.time} · {visit.visitType || "In person"}</Text>
      </View>)}
    </ScrollView>
  </View>;
}
