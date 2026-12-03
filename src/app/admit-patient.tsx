import { useEffect, useState } from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import NavigationHeader from "@/components/NavigationHeader";
import { getPatientById } from "@/services/authService";
import { showError } from "@/services/toastService";

const c = { bg: "#F4F8F6", ink: "#183F3C", muted: "#788D87", teal: "#087C69", mint: "#E2F3ED", line: "#DCE8E2", white: "#FFFFFF" };

export default function AdmitPatientScreen() {
  const { appointment } = useLocalSearchParams<{ appointment?: string }>();
  const [appointmentData, setAppointmentData] = useState<any>(null);
  const [patient, setPatient] = useState<any>(null);
  const [diagnosis, setDiagnosis] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!appointment) return;
        const parsed = JSON.parse(appointment);
        const profile = await getPatientById(parsed.patientUserId);
        if (active) { setAppointmentData(parsed); setPatient(profile); }
      } catch (error: any) {
        showError(error?.response?.data?.message || "Unable to load patient details.");
      } finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [appointment]);

  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
    <NavigationHeader title="Admit patient" showBack />
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 18, paddingBottom: 36 }}>
      <Text style={{ color: c.teal, fontSize: 10, fontWeight: "800", letterSpacing: 1 }}>INPATIENT CARE</Text>
      <Text style={{ color: c.ink, fontSize: 25, fontWeight: "800", marginTop: 6 }}>Admit patient</Text>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 4, marginBottom: 17 }}>Review patient details, diagnosis and care plan.</Text>
      {loading ? <ActivityIndicator color={c.teal} style={{ marginTop: 30 }} /> : patient && appointmentData ? <>
        <View style={{ backgroundColor: c.white, borderRadius: 17, borderWidth: 1, borderColor: c.line, padding: 15, marginBottom: 13 }}>
          <Text style={{ color: c.ink, fontSize: 15, fontWeight: "800", marginBottom: 12 }}>Patient details</Text>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 14 }}>
            {patient.photo ? <Image source={{ uri: patient.photo }} style={{ width: 48, height: 48, borderRadius: 15, backgroundColor: c.mint }} /> : <View style={{ width: 48, height: 48, borderRadius: 15, backgroundColor: c.mint, alignItems: "center", justifyContent: "center" }}><Ionicons name="person" size={23} color={c.teal} /></View>}
            <View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: c.ink, fontSize: 15, fontWeight: "800" }}>{patient.name}</Text><Text style={{ color: c.muted, fontSize: 11, marginTop: 3 }}>{patient.patientUserId || patient.id}</Text></View>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {[["Age", patient.age], ["Gender", patient.gender], ["Blood group", patient.bloodGroup], ["Phone", patient.phoneNo]].map(([label, value]) => <View key={label} style={{ width: "48%", backgroundColor: c.bg, borderRadius: 10, padding: 10 }}><Text style={{ color: c.muted, fontSize: 10 }}>{label}</Text><Text style={{ color: c.ink, fontSize: 12, fontWeight: "700", marginTop: 4 }}>{value || "—"}</Text></View>)}
          </View>
        </View>
        <View style={{ backgroundColor: c.white, borderRadius: 17, borderWidth: 1, borderColor: c.line, padding: 15, marginBottom: 13 }}>
          <Text style={{ color: c.ink, fontSize: 15, fontWeight: "800" }}>Admitting diagnosis</Text>
          <Text style={{ color: c.muted, fontSize: 11, marginTop: 4, marginBottom: 10 }}>Enter the diagnosis associated with this admission.</Text>
          <TextInput value={diagnosis} onChangeText={setDiagnosis} placeholder="Enter diagnosis" placeholderTextColor="#91A39C" multiline style={{ minHeight: 88, textAlignVertical: "top", backgroundColor: c.bg, borderWidth: 1, borderColor: c.line, borderRadius: 11, padding: 12, color: c.ink, fontSize: 13 }} accessibilityLabel="Admitting diagnosis" />
        </View>
        <View style={{ backgroundColor: c.mint, borderRadius: 14, padding: 14, marginBottom: 15, flexDirection: "row", alignItems: "center" }}>
          <Ionicons name="bed-outline" size={20} color={c.teal} />
          <View style={{ flex: 1, marginLeft: 10 }}><Text style={{ color: c.ink, fontSize: 13, fontWeight: "800" }}>Room assignment</Text><Text style={{ color: c.muted, fontSize: 11, marginTop: 3 }}>Choose a ward, room and available bed in the next step.</Text></View>
          <Ionicons name="chevron-forward" size={17} color={c.teal} />
        </View>
        <Pressable disabled={!diagnosis.trim() || appointmentData.status !== "Scheduled"} onPress={() => router.push({ pathname: "/assign-bed", params: { appointment: JSON.stringify(appointmentData), diagnosis: diagnosis.trim() } })} accessibilityRole="button" style={{ backgroundColor: !diagnosis.trim() || appointmentData.status !== "Scheduled" ? "#9BBEB3" : c.teal, borderRadius: 12, paddingVertical: 15, alignItems: "center", flexDirection: "row", justifyContent: "center" }}>
          <Ionicons name="bed-outline" size={18} color={c.white} /><Text style={{ color: c.white, fontSize: 13, fontWeight: "800", marginLeft: 8 }}>Continue to bed assignment</Text>
        </Pressable>
      </> : <Text style={{ color: c.muted, textAlign: "center", marginTop: 30 }}>Patient information could not be loaded.</Text>}
    </ScrollView>
  </KeyboardAvoidingView>;
}
