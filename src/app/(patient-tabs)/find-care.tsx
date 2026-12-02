import { useMemo, useState, useCallback } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getDoctors } from "@/services/doctorService";

const colors = { bg: "#F4F7F6", ink: "#183D3E", muted: "#718887", teal: "#008F83", mint: "#E2F2EE", line: "#DCE7E4", white: "#FFFFFF" };

export default function FindCareScreen() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All care");
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let active = true;
    getDoctors().then((data) => { if (active) setDoctors(data); })
      .catch((error) => console.warn("Unable to load doctors:", error?.response?.status || "network error"))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));

  const categories = useMemo(() => ["All care", ...Array.from(new Set(doctors.map((doctor) => doctor.specialization).filter(Boolean))).slice(0, 2)], [doctors]);
  const filtered = doctors.filter((doctor) => {
    const matchesCategory = category === "All care" || doctor.specialization === category;
    const search = query.trim().toLowerCase();
    const matchesSearch = !search || [doctor.name, doctor.specialization, doctor.department, doctor.qualification].some((value) => String(value || "").toLowerCase().includes(search));
    return matchesCategory && matchesSearch;
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 22, paddingBottom: 32 }}>
        <Text style={{ color: colors.teal, fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>HARBOR HEALTH</Text>
        <Text style={{ color: colors.ink, fontSize: 29, fontWeight: "700", marginTop: 9 }}>Find your care</Text>
        <Text style={{ color: colors.muted, fontSize: 14, marginTop: 5, marginBottom: 22 }}>The right specialist, close to you.</Text>

        <View style={{ height: 52, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, flexDirection: "row", alignItems: "center", paddingHorizontal: 15 }}>
          <Ionicons name="search-outline" size={20} color={colors.muted} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Name, specialty, or condition" placeholderTextColor="#91A3A0" style={{ flex: 1, marginLeft: 11, color: colors.ink, fontSize: 14 }} accessibilityLabel="Search doctors by name or specialty" />
          {query.length > 0 ? <Pressable onPress={() => setQuery("")} accessibilityRole="button" accessibilityLabel="Clear search"><Ionicons name="close-circle" size={19} color={colors.muted} /></Pressable> : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingVertical: 17 }}>
          {categories.map((item) => <Pressable key={item} onPress={() => setCategory(item)} accessibilityRole="button" accessibilityState={{ selected: category === item }} style={{ borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: category === item ? colors.ink : colors.white, borderWidth: 1, borderColor: category === item ? colors.ink : colors.line }}>
            <Text style={{ color: category === item ? colors.white : colors.ink, fontSize: 12, fontWeight: "700" }}>{item}</Text>
          </Pressable>)}
        </ScrollView>

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <View><Text style={{ color: colors.ink, fontSize: 20, fontWeight: "700" }}>{category === "All care" ? "Our specialists" : category}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>{filtered.length} {filtered.length === 1 ? "specialist" : "specialists"}</Text></View>
          <Ionicons name="options-outline" size={21} color={colors.teal} />
        </View>

        {loading ? <ActivityIndicator color={colors.teal} style={{ marginTop: 35 }} /> : filtered.length === 0 ? <View style={{ backgroundColor: colors.white, borderRadius: 18, padding: 24, alignItems: "center" }}><Ionicons name="search-outline" size={30} color={colors.muted} /><Text style={{ color: colors.ink, fontWeight: "700", marginTop: 10 }}>No specialists found</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 5, textAlign: "center" }}>Try another name or specialty.</Text></View> : filtered.map((doctor) => <View key={doctor.id} style={{ backgroundColor: colors.white, borderRadius: 17, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.line }}>
          <Pressable onPress={() => router.push({ pathname: "/(patient-tabs)/add-appointment", params: { doctorId: String(doctor.id) } })} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" }}><Ionicons name="person" size={21} color={colors.teal} /></View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: colors.ink, fontSize: 16, fontWeight: "700" }}>Dr. {doctor.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{doctor.specialization || doctor.department || "Medical specialist"}</Text>
              {doctor.qualification ? <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{doctor.qualification}</Text> : null}
            </View>
            <Ionicons name="chevron-forward" size={19} color={colors.muted} />
          </Pressable>
          <Pressable onPress={() => router.push({ pathname: "/(patient-tabs)/add-appointment", params: { doctorId: String(doctor.id) } })} accessibilityRole="button" style={{ marginTop: 14, borderRadius: 11, backgroundColor: colors.mint, paddingVertical: 10, paddingHorizontal: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: colors.ink, fontSize: 12, fontWeight: "700" }}>Book a visit</Text><Text style={{ color: colors.teal, fontSize: 12, fontWeight: "700" }}>Continue  →</Text>
          </Pressable>
        </View>)}
      </ScrollView>
    </View>
  );
}
