import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getAppointments } from "@/services/appointmentService";
import { getPatients } from "@/services/patientService";
import { getUser } from "@/storage/authStorage";

const colors = { bg: "#F4F7F6", ink: "#183D3E", muted: "#718887", teal: "#008F83", white: "#FFFFFF", line: "#DCE7E4" };

export default function PatientRecordsScreen() {
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [visits, setVisits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([getUser(), getPatients(), getAppointments()]).then(([user, patients, appointments]) => {
      if (!active) return;
      setAdmissions(patients.filter((item: any) => item.patientUserId === user.patientUserId).sort((a: any, b: any) => new Date(b.admissionDate || b.createdAt || 0).getTime() - new Date(a.admissionDate || a.createdAt || 0).getTime()));
      setVisits(appointments.filter((item: any) => item.patientUserId === user.patientUserId && item.status !== "Scheduled").sort((a: any, b: any) => new Date(b.date + "T" + b.time + ":00+05:30").getTime() - new Date(a.date + "T" + a.time + ":00+05:30").getTime()));
    }).catch((error) => console.warn("Unable to load records:", error?.response?.status || "network error")).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));
  return <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingTop: 22, paddingBottom: 35 }}>
      <Text style={{ color: colors.teal, fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>HMS</Text>
      <Text style={{ color: colors.ink, fontSize: 29, fontWeight: "700", marginTop: 9 }}>Your records</Text>
      <Text style={{ color: colors.muted, fontSize: 14, marginTop: 5, marginBottom: 22 }}>Completed and cancelled visits, plus your admission history.</Text>
      {loading ? <ActivityIndicator color={colors.teal} style={{ marginTop: 30 }} /> : <>
        <View style={{ backgroundColor: colors.ink, borderRadius: 18, padding: 18, marginBottom: 22 }}>
          <Text style={{ color: "#B9D9D3", fontSize: 10, fontWeight: "800", letterSpacing: 0.8 }}>RECORD SUMMARY</Text>
          <View style={{ flexDirection: "row", marginTop: 14 }}>
            <View style={{ flex: 1 }}><Text style={{ color: colors.white, fontSize: 25, fontWeight: "700" }}>{visits.length}</Text><Text style={{ color: "#C1D6D3", fontSize: 11, marginTop: 3 }}>Appointment history</Text></View>
            <View style={{ flex: 1 }}><Text style={{ color: colors.white, fontSize: 25, fontWeight: "700" }}>{admissions.length}</Text><Text style={{ color: "#C1D6D3", fontSize: 11, marginTop: 3 }}>Admission records</Text></View>
          </View>
        </View>
        <Text style={{ color: colors.ink, fontSize: 19, fontWeight: "700", marginBottom: 12 }}>Admission history</Text>
        {admissions.length === 0 ? <View style={{ backgroundColor: colors.white, borderRadius: 16, padding: 18, marginBottom: 20 }}><Text style={{ color: colors.muted, fontSize: 13 }}>No admission records available.</Text></View> : admissions.map((item) => <View key={item.id} style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 15, marginBottom: 10 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: colors.ink, fontSize: 15, fontWeight: "700", flex: 1 }}>Hospital admission</Text><Text style={{ color: item.status === "Admitted" ? colors.teal : colors.muted, fontSize: 11, fontWeight: "700" }}>{item.status}</Text></View>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>Doctor: Dr. {item.doctorName || "—"}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Room: {item.roomNo || "—"}{item.bedNo ? " · Bed " + item.bedNo : ""}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Admitted: {item.admissionDate || "—"}{item.dischargeDate ? " · Discharged: " + item.dischargeDate : ""}</Text>
          {item.disease ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Condition: {item.disease}</Text> : null}
        </View>)}
        <Text style={{ color: colors.ink, fontSize: 19, fontWeight: "700", marginTop: 12, marginBottom: 12 }}>Appointment history</Text>
        {visits.length === 0 ? <View style={{ backgroundColor: colors.white, borderRadius: 16, padding: 18 }}><Text style={{ color: colors.muted, fontSize: 13 }}>No past visit records available.</Text></View> : visits.map((item) => <View key={item.id} style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 15, marginBottom: 10, flexDirection: "row", alignItems: "center" }}>
          <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: "#E2F2EE", alignItems: "center", justifyContent: "center" }}><Ionicons name="document-text-outline" size={20} color={colors.teal} /></View>
          <View style={{ flex: 1, marginLeft: 12 }}><Text style={{ color: colors.ink, fontSize: 14, fontWeight: "700" }}>Dr. {item.doctor}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{item.date} · {item.time}</Text><Text style={{ color: colors.muted, fontSize: 10, marginTop: 3 }}>{item.visitType || "In person"}</Text></View>
          <Text style={{ color: item.status === "Cancelled" ? "#B66B68" : "#39866C", fontSize: 10, fontWeight: "700" }}>{item.status}</Text>
        </View>)}
      </>}
    </ScrollView>
  </View>;
}
