import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import NavigationHeader from "@/components/NavigationHeader";
import { createPatient, getRoomOccupancy } from "@/services/patientService";
import { showError, showSuccess } from "@/services/toastService";

const c = { bg: "#F4F8F6", ink: "#183F3C", muted: "#788D87", teal: "#087C69", mint: "#E2F3ED", line: "#DCE8E2", white: "#FFFFFF" };
const roomTypes = [
  { name: "General", rooms: Array.from({ length: 50 }, (_, i) => String(i + 1).padStart(3, "0")), beds: ["A"] },
  { name: "Semi-private", type: "Semi", rooms: Array.from({ length: 10 }, (_, i) => String(101 + i)), beds: [] },
  { name: "ICU", rooms: Array.from({ length: 10 }, (_, i) => String(201 + i)), beds: ["A"] },
  { name: "Private", rooms: Array.from({ length: 15 }, (_, i) => String(301 + i)), beds: ["A"] },
  { name: "Deluxe", rooms: Array.from({ length: 10 }, (_, i) => String(401 + i)), beds: ["A"] },
];

export default function AssignBedScreen() {
  const { appointment, diagnosis } = useLocalSearchParams<{ appointment?: string; diagnosis?: string }>();
  const appointmentData = useMemo(() => { try { return appointment ? JSON.parse(appointment) : null; } catch { return null; } }, [appointment]);
  const [occupancy, setOccupancy] = useState<any[]>([]);
  const [selectedType, setSelectedType] = useState("General");
  const [roomNo, setRoomNo] = useState("");
  const [bedNo, setBedNo] = useState("");
  const [loading, setLoading] = useState(true);
  const [occupancyError, setOccupancyError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getRoomOccupancy().then((data) => { if (active) { setOccupancy(data); setOccupancyError(false); } })
      .catch((error) => { if (active) { setOccupancyError(true); showError(error?.response?.data?.message || "Unable to load room occupancy."); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [appointment]);

  const semi = selectedType === "Semi-private";
  const bedsForRoom = useMemo(() => roomNo ? (semi && Number(roomNo) > 105 ? ["A", "B", "C"] : ["A", "B"]) : [], [roomNo, semi]);
  const roomOccupancy = (room: string) => occupancy.filter((item) => item.roomNo === room);
  const occupiedBeds = (room: string) => roomOccupancy(room).map((item) => item.bedNo || "A");
  const isRoomFull = (room: string, semiRoom: boolean) => semiRoom ? occupiedBeds(room).length >= (Number(room) <= 105 ? 2 : 3) : roomOccupancy(room).length > 0;

  async function retryOccupancy() {
    setLoading(true);
    try {
      setOccupancy(await getRoomOccupancy());
      setOccupancyError(false);
    } catch (error: any) {
      setOccupancyError(true);
      showError(error?.response?.data?.message || "Unable to load room occupancy.");
    } finally {
      setLoading(false);
    }
  }

  async function confirmAssignment() {
    if (!appointmentData || occupancyError || !roomNo || (semi && !bedNo)) { showError("Select an available room and bed."); return; }
    if (appointmentData.status !== "Scheduled") { showError("This appointment is no longer available for admission."); return; }
    setSaving(true);
    try {
      await createPatient({ appointmentId: appointmentData.id, disease: String(diagnosis || ""), roomNo, roomType: semi ? "Semi" : selectedType, bedNo: semi ? bedNo : "" });
      showSuccess("Patient admitted and bed assigned.");
      router.replace("/(doctor-tabs)/patients");
    } catch (error: any) {
      showError(error?.response?.data?.message || "Unable to assign this bed. Refresh availability and try again.");
      try { setOccupancy(await getRoomOccupancy()); setOccupancyError(false); } catch { setOccupancyError(true); /* preserve the original booking error */ }
    } finally { setSaving(false); }
  }

  return <View style={{ flex: 1, backgroundColor: c.bg }}>
    <NavigationHeader title="Assign bed" showBack />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 17, paddingBottom: 35 }}>
      <Text style={{ color: c.teal, fontSize: 10, fontWeight: "800", letterSpacing: 1 }}>INPATIENT CARE</Text>
      <Text style={{ color: c.ink, fontSize: 25, fontWeight: "800", marginTop: 6 }}>Assign bed</Text>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 4, marginBottom: 15 }}>Choose an available room for {appointmentData?.patient || "the patient"}.</Text>
      <View style={{ backgroundColor: c.white, borderRadius: 15, borderWidth: 1, borderColor: c.line, padding: 13, flexDirection: "row", gap: 14, marginBottom: 13 }}>
        <View style={{ flex: 1 }}><Text style={{ color: c.muted, fontSize: 10 }}>Patient</Text><Text style={{ color: c.ink, fontWeight: "800", fontSize: 13, marginTop: 4 }}>{appointmentData?.patient || "—"}</Text></View>
        <View style={{ flex: 1 }}><Text style={{ color: c.muted, fontSize: 10 }}>Diagnosis</Text><Text style={{ color: c.ink, fontWeight: "700", fontSize: 12, marginTop: 4 }}>{diagnosis || "—"}</Text></View>
      </View>
      {loading ? <ActivityIndicator color={c.teal} style={{ marginVertical: 25 }} /> : occupancyError ? <View style={{ backgroundColor: c.white, borderRadius: 14, padding: 16, marginBottom: 12 }}><Text style={{ color: c.ink, fontWeight: "700", fontSize: 13 }}>Room availability is unavailable</Text><Text style={{ color: c.muted, fontSize: 11, marginTop: 5 }}>Refresh availability before assigning a bed.</Text><Pressable onPress={retryOccupancy} accessibilityRole="button" style={{ backgroundColor: c.teal, borderRadius: 10, padding: 12, alignItems: "center", marginTop: 12 }}><Text style={{ color: c.white, fontWeight: "800", fontSize: 12 }}>Retry availability</Text></Pressable></View> : roomTypes.map((type) => {
        const active = selectedType === type.name;
        return <View key={type.name} style={{ backgroundColor: c.white, borderRadius: 15, borderWidth: 1, borderColor: active ? c.teal : c.line, padding: 13, marginBottom: 11 }}>
          <Pressable onPress={() => { setSelectedType(type.name); setRoomNo(""); setBedNo(""); }} accessibilityRole="button" accessibilityState={{ selected: active }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <View><Text style={{ color: c.ink, fontSize: 14, fontWeight: "800" }}>{type.name}</Text><Text style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>{type.rooms.length} rooms · {type.name === "Semi-private" ? "2–3 beds per room" : "Single occupancy"}</Text></View>
            <Ionicons name={active ? "radio-button-on" : "radio-button-off"} size={19} color={c.teal} />
          </Pressable>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
            {type.rooms.map((room) => {
              const occupied = isRoomFull(room, type.name === "Semi-private");
              const selected = roomNo === room && active;
              return <Pressable key={room} disabled={occupied || !appointmentData || appointmentData.status !== "Scheduled"} onPress={() => { setSelectedType(type.name); setRoomNo(room); setBedNo(""); }} accessibilityRole="button" accessibilityState={{ selected, disabled: occupied || !appointmentData || appointmentData.status !== "Scheduled" }} style={{ width: "18%", minHeight: 48, borderRadius: 9, borderWidth: 1, borderColor: selected ? c.teal : occupied ? "#E8D7D5" : c.line, backgroundColor: selected ? c.teal : occupied ? "#F8EEEE" : c.bg, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: selected ? c.white : occupied ? "#B66B68" : c.ink, fontSize: 11, fontWeight: "800" }}>{room}</Text>
                <Text style={{ color: selected ? "#D6F1E8" : occupied ? "#B66B68" : c.muted, fontSize: 8, marginTop: 2 }}>{occupied ? "Full" : "Open"}</Text>
              </Pressable>;
            })}
          </View>
          {active && semi && roomNo ? <View style={{ marginTop: 13 }}><Text style={{ color: c.ink, fontSize: 12, fontWeight: "800", marginBottom: 8 }}>Select bed · Room {roomNo}</Text><View style={{ flexDirection: "row", gap: 9 }}>{bedsForRoom.map((bed) => { const occupied = occupiedBeds(roomNo).includes(bed); const selected = bedNo === bed; return <Pressable key={bed} disabled={occupied || !appointmentData || appointmentData.status !== "Scheduled"} onPress={() => setBedNo(bed)} accessibilityRole="button" style={{ flex: 1, paddingVertical: 13, borderRadius: 10, backgroundColor: selected ? c.teal : occupied ? "#F8EEEE" : c.bg, borderWidth: 1, borderColor: selected ? c.teal : c.line, alignItems: "center" }}><Ionicons name="bed-outline" size={17} color={selected ? c.white : occupied ? "#B66B68" : c.teal} /><Text style={{ color: selected ? c.white : c.ink, fontWeight: "800", fontSize: 12, marginTop: 4 }}>Bed {bed}</Text><Text style={{ color: selected ? "#D6F1E8" : c.muted, fontSize: 9, marginTop: 2 }}>{occupied ? "Occupied" : "Available"}</Text></Pressable>; })}</View></View> : null}
        </View>;
      })}
      <View style={{ flexDirection: "row", justifyContent: "space-around", backgroundColor: c.white, borderRadius: 12, padding: 11, marginBottom: 13 }}><Text style={{ color: c.teal, fontSize: 10 }}>● Available</Text><Text style={{ color: "#B66B68", fontSize: 10 }}>● Occupied</Text><Text style={{ color: c.ink, fontSize: 10 }}>● Selected</Text></View>
      <Pressable onPress={confirmAssignment} disabled={saving || occupancyError || !appointmentData || appointmentData.status !== "Scheduled" || !roomNo || (semi && !bedNo)} accessibilityRole="button" style={{ backgroundColor: saving || occupancyError || !appointmentData || appointmentData.status !== "Scheduled" || !roomNo || (semi && !bedNo) ? "#9BBEB3" : c.teal, borderRadius: 12, paddingVertical: 15, alignItems: "center", flexDirection: "row", justifyContent: "center" }}>{saving ? <ActivityIndicator color={c.white} /> : <><Ionicons name="checkmark-circle-outline" size={18} color={c.white} /><Text style={{ color: c.white, fontSize: 13, fontWeight: "800", marginLeft: 8 }}>Confirm bed assignment</Text></>}</Pressable>
    </ScrollView>
  </View>;
}
