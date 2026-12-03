import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getUser } from "@/storage/authStorage";

const colors = { bg: "#F4F7F6", ink: "#183D3E", muted: "#718887", teal: "#008F83", mint: "#E2F2EE", white: "#FFFFFF", line: "#DCE7E4" };

export default function DoctorDashboard() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let active = true;
    getUser().then((currentUser) => { if (active) setUser(currentUser); })
      .catch((error) => console.warn("Unable to load doctor profile:", error?.response?.status || "network error"))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));

  const tile = (icon: any, title: string, description: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 15, flexDirection: "row", alignItems: "center", marginBottom: 11 }}>
      <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" }}><Ionicons name={icon} size={21} color={colors.teal} /></View>
      <View style={{ flex: 1, marginLeft: 12 }}><Text style={{ color: colors.ink, fontSize: 14, fontWeight: "700" }}>{title}</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{description}</Text></View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );

  return <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingTop: 22, paddingBottom: 35 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 25 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.teal, fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>HMS · CLINICIAN</Text>
          <Text style={{ color: colors.ink, fontSize: 26, fontWeight: "700", marginTop: 9 }}>Hello, Dr. {user?.name?.split(" ")[0] || "Doctor"}</Text>
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 5 }}>Your clinical workspace.</Text>
        </View>
        <Pressable onPress={() => router.push("/(doctor-tabs)/alerts")} accessibilityRole="button" accessibilityLabel="Open alerts" style={{ width: 43, height: 43, borderRadius: 14, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" }}><Ionicons name="notifications-outline" size={21} color={colors.ink} /></Pressable>
      </View>
      {loading ? <ActivityIndicator color={colors.teal} style={{ marginTop: 35 }} /> : <>
        <View style={{ backgroundColor: colors.ink, borderRadius: 19, padding: 18, marginBottom: 23 }}>
          <Text style={{ color: "#B9D9D3", fontSize: 10, fontWeight: "800", letterSpacing: 0.8 }}>CLINICAL WORKSPACE</Text>
          <Text style={{ color: colors.white, fontSize: 20, fontWeight: "700", marginTop: 10 }}>Good care starts with a clear view.</Text>
          <Text style={{ color: "#C1D6D3", fontSize: 12, lineHeight: 18, marginTop: 6 }}>Manage your schedule, review patient records and stay informed about care updates.</Text>
        </View>
        <Text style={{ color: colors.ink, fontSize: 19, fontWeight: "700", marginBottom: 12 }}>Your workspace</Text>
        {tile("calendar-outline", "Schedule", "Manage upcoming visits and appointment actions", () => router.push("/(doctor-tabs)/schedule"))}
        {tile("folder-open-outline", "Patient records", "Review assigned patients and admission details", () => router.push("/(doctor-tabs)/patients"))}
        {tile("notifications-outline", "Alerts", "See current care and admission updates", () => router.push("/(doctor-tabs)/alerts"))}
        <Pressable onPress={() => router.push("/(doctor-tabs)/profile")} accessibilityRole="button" style={{ backgroundColor: colors.mint, borderRadius: 15, padding: 15, flexDirection: "row", alignItems: "center", marginTop: 5 }}>
          <Ionicons name="person-circle-outline" size={22} color={colors.teal} />
          <Text style={{ color: colors.ink, fontSize: 12, fontWeight: "700", flex: 1, marginLeft: 10 }}>Manage your profile</Text>
          <Ionicons name="arrow-forward" size={17} color={colors.teal} />
        </Pressable>
      </>}
    </ScrollView>
  </View>;
}
