import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import NavigationHeader from "@/components/NavigationHeader";
import { getPatients, updatePatient } from "@/services/patientService";
import { showError, showSuccess } from "@/services/toastService";

const c = { bg: "#F4F8F6", ink: "#183F3C", muted: "#788D87", teal: "#087C69", mint: "#E2F3ED", line: "#DCE8E2", white: "#FFFFFF" };

export default function UpdateDiagnosisScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [patient, setPatient] = useState<any>(null);
  const [diagnosis, setDiagnosis] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getPatients().then((items) => {
      const record = items.find((item: any) => item.id === id);
      if (!record) { showError("Patient record not found."); return; }
      if (active) { setPatient(record); setDiagnosis(record.disease || ""); }
    }).catch((error) => showError(error?.response?.data?.message || "Unable to load patient record."))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  async function saveDiagnosis() {
    if (!diagnosis.trim()) { showError("Enter an updated diagnosis."); return; }
    if (!patient) return;
    setSaving(true);
    try {
      await updatePatient(patient.id, { ...patient, disease: diagnosis.trim() });
      showSuccess("Diagnosis updated.");
      router.back();
    } catch (error: any) {
      showError(error?.response?.data?.message || "Unable to update diagnosis.");
    } finally { setSaving(false); }
  }

  return <View style={{ flex: 1, backgroundColor: c.bg }}>
    <NavigationHeader title="Update diagnosis" showBack />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingBottom: 35 }}>
      <Text style={{ color: c.teal, fontSize: 10, fontWeight: "800", letterSpacing: 1 }}>PATIENT CARE</Text>
      <Text style={{ color: c.ink, fontSize: 25, fontWeight: "800", marginTop: 6 }}>Update diagnosis</Text>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 4, marginBottom: 17 }}>Review the current condition and save the updated diagnosis.</Text>
      {loading ? <ActivityIndicator color={c.teal} style={{ marginTop: 30 }} /> : patient ? <>
        <View style={{ backgroundColor: c.white, borderRadius: 16, borderWidth: 1, borderColor: c.line, padding: 15, marginBottom: 13 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}><View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: c.mint, alignItems: "center", justifyContent: "center" }}><Ionicons name="person-outline" size={20} color={c.teal} /></View><View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: c.ink, fontSize: 14, fontWeight: "800" }}>{patient.name}</Text><Text style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>{patient.id} · {patient.age || "Age not recorded"}</Text></View><Text style={{ color: c.teal, fontSize: 10, fontWeight: "700" }}>{patient.status}</Text></View>
        </View>
        <View style={{ backgroundColor: c.white, borderRadius: 16, borderWidth: 1, borderColor: c.line, padding: 15, marginBottom: 13 }}>
          <Text style={{ color: c.ink, fontSize: 14, fontWeight: "800" }}>Current diagnosis</Text>
          <View style={{ backgroundColor: c.bg, borderRadius: 10, padding: 12, marginTop: 9 }}><Text style={{ color: c.muted, fontSize: 12 }}>{patient.disease || "No diagnosis recorded."}</Text></View>
          <Text style={{ color: c.ink, fontSize: 14, fontWeight: "800", marginTop: 17 }}>Updated diagnosis</Text>
          <TextInput value={diagnosis} onChangeText={setDiagnosis} placeholder="Enter diagnosis" placeholderTextColor="#91A39C" multiline style={{ minHeight: 105, textAlignVertical: "top", backgroundColor: c.bg, borderWidth: 1, borderColor: c.line, borderRadius: 10, padding: 12, color: c.ink, fontSize: 13, marginTop: 9 }} accessibilityLabel="Updated diagnosis" />
          <Text style={{ color: c.muted, fontSize: 10, marginTop: 8 }}>This field updates the diagnosis stored on the patient admission record.</Text>
        </View>
        <Pressable onPress={saveDiagnosis} disabled={saving} accessibilityRole="button" style={{ backgroundColor: saving ? "#9BBEB3" : c.teal, borderRadius: 12, paddingVertical: 15, alignItems: "center", flexDirection: "row", justifyContent: "center" }}>{saving ? <ActivityIndicator color={c.white} /> : <><Ionicons name="save-outline" size={18} color={c.white} /><Text style={{ color: c.white, fontSize: 13, fontWeight: "800", marginLeft: 8 }}>Save diagnosis</Text></>}</Pressable>
      </> : <Text style={{ color: c.muted }}>Patient record unavailable.</Text>}
    </ScrollView>
  </View>;
}
