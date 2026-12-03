import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { nanoid } from "nanoid";
import { getDoctors } from "@/services/doctorService";
import { createAppointment, getAppointments, getAvailableAppointmentSlots } from "@/services/appointmentService";
import { getPatients } from "@/services/patientService";
import { getUser } from "@/storage/authStorage";
import { scheduleAppointmentTimeNotifications, scheduleReminderNotification } from "@/services/notificationService";
import { showError } from "@/services/toastService";
import ConfirmationDialog from "@/components/ConfirmationDialog";

const c = { bg: "#F4F8F6", ink: "#183F3C", muted: "#788D87", teal: "#087C69", mint: "#E2F3ED", line: "#DCE8E2", white: "#FFFFFF", pale: "#F0F6F3" };
const dateKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const prettyTime = (time: string) => { const [hour, minute] = time.split(":").map(Number); return new Date(2000, 0, 1, hour, minute).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }); };

export default function BookVisitScreen() {
  const { doctorId } = useLocalSearchParams<{ doctorId?: string }>();
  const dayOptions = useMemo(() => {
    const [year, month, day] = dateKey(new Date()).split("-").map(Number);
    return Array.from({ length: 7 }, (_, index) => new Date(Date.UTC(year, month - 1, day + index, 6)));
  }, []);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState(String(doctorId || ""));
  const [selectedDate, setSelectedDate] = useState(dateKey(new Date()));
  const [selectedTime, setSelectedTime] = useState("");
  const [visitType, setVisitType] = useState<"In person" | "Video visit">("In person");
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(Boolean(doctorId));
  const [submitting, setSubmitting] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [reminder, setReminder] = useState<any>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    getDoctors().then((data) => { if (active) setDoctors(data); })
      .catch((error) => console.warn("Unable to load doctors:", error?.response?.status || "network error"))
      .finally(() => { if (active) setLoadingDoctors(false); });
    return () => { active = false; };
  }, []));

  useEffect(() => {
    let active = true;
    if (!selectedDoctorId || !selectedDate) return () => { active = false; };
    getAvailableAppointmentSlots(selectedDoctorId, selectedDate)
      .then((available) => { if (active) setSlots(available); })
      .catch((error) => { if (active) { setSlots([]); showError(error?.response?.data?.message || "Unable to load available times."); } })
      .finally(() => { if (active) setLoadingSlots(false); });
    return () => { active = false; };
  }, [selectedDoctorId, selectedDate]);

  const selectedDoctor = doctors.find((doctor) => String(doctor.id) === selectedDoctorId);
  const groupedSlots = useMemo(() => ({
    morning: slots.filter((time) => Number(time.slice(0, 2)) < 12),
    afternoon: slots.filter((time) => Number(time.slice(0, 2)) >= 12 && Number(time.slice(0, 2)) < 17),
    evening: slots.filter((time) => Number(time.slice(0, 2)) >= 17),
  }), [slots]);

  async function bookVisit() {
    if (!selectedDoctor) { showError("Please select a doctor."); return; }
    if (!selectedTime) { showError("Please select an available time."); return; }
    setSubmitting(true);
    try {
      const user = await getUser();
      if (!user?.patientUserId) {
        showError("Your session has expired. Please sign in again.");
        router.replace("/login");
        return;
      }
      const [appointments, patients] = await Promise.all([getAppointments(), getPatients()]);
      const scheduled = appointments.find((item: any) => item.patientUserId === user.patientUserId && item.status === "Scheduled");
      if (scheduled) { showError("You already have a scheduled appointment."); return; }
      if (patients.some((item: any) => item.patientUserId === user.patientUserId && item.status === "Admitted")) {
        showError("You must be discharged before booking another visit."); return;
      }
      const booked = appointments.some((item: any) => item.doctorId === selectedDoctor.id && item.date === selectedDate && item.time === selectedTime && item.status === "Scheduled");
      if (booked) { showError("This time was just booked. Please choose another slot."); return; }
      await createAppointment({
        id: "APT-" + nanoid(8), patientUserId: user.patientUserId, patient: user.name,
        patientEmail: user.email, age: user.age, gender: user.gender, phoneNo: user.phoneNo,
        bloodGroup: user.bloodGroup, photo: user.photo, doctor: selectedDoctor.name,
        doctorId: selectedDoctor.id, date: selectedDate, time: selectedTime,
        visitType, status: "Scheduled",
      });
      try { await scheduleAppointmentTimeNotifications({ patient: user.name, doctor: selectedDoctor.name, date: selectedDate, time: selectedTime }); }
      catch (error: any) { console.warn("Local appointment notification failed:", error?.message || "unknown error"); }
      setReminder({ doctor: selectedDoctor.name, date: selectedDate, time: selectedTime });
      setDialogVisible(true);
    } catch (error: any) {
      showError(error?.response?.data?.message || "Unable to book this visit.");
    } finally { setSubmitting(false); }
  }

  return <View style={{ flex: 1, backgroundColor: c.bg }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 18, paddingBottom: 34 }}>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 18 }}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back" style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.white, alignItems: "center", justifyContent: "center", marginRight: 11 }}><Ionicons name="arrow-back" size={19} color={c.ink} /></Pressable>
        <View><Text style={{ color: c.teal, fontSize: 10, fontWeight: "800", letterSpacing: 1 }}>PATIENT PORTAL</Text><Text style={{ color: c.ink, fontSize: 25, fontWeight: "800", marginTop: 3 }}>Book a visit</Text></View>
      </View>
      <Text style={{ color: c.muted, fontSize: 13, marginBottom: 18 }}>A little time for your health.</Text>

      <Text style={{ color: c.ink, fontSize: 15, fontWeight: "800", marginBottom: 10 }}>Choose your specialist</Text>
      {loadingDoctors ? <ActivityIndicator color={c.teal} style={{ marginVertical: 22 }} /> : doctors.map((doctor) => {
        const selected = String(doctor.id) === selectedDoctorId;
        return <Pressable key={doctor.id} onPress={() => { setSelectedDoctorId(String(doctor.id)); setSelectedTime(""); setSlots([]); setLoadingSlots(true); }} accessibilityRole="button" accessibilityState={{ selected }} style={{ backgroundColor: selected ? "#E6F4EF" : c.white, borderWidth: 1, borderColor: selected ? c.teal : c.line, borderRadius: 15, padding: 13, flexDirection: "row", alignItems: "center", marginBottom: 9 }}>
          <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: selected ? c.teal : c.mint, alignItems: "center", justifyContent: "center" }}><Ionicons name="person" size={21} color={selected ? c.white : c.teal} /></View>
          <View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: c.ink, fontSize: 13, fontWeight: "800" }}>Dr. {doctor.name}</Text><Text style={{ color: c.muted, fontSize: 11, marginTop: 4 }}>{doctor.specialization || doctor.department || "General care"} · {doctor.qualification || "Specialist"}</Text></View>
          <Ionicons name={selected ? "checkmark-circle" : "ellipse-outline"} size={20} color={c.teal} />
        </Pressable>;
      })}

      <View style={{ backgroundColor: c.white, borderRadius: 17, padding: 15, borderWidth: 1, borderColor: c.line, marginTop: 10, marginBottom: 13 }}>
        <Text style={{ color: c.ink, fontSize: 15, fontWeight: "800" }}>Visit type</Text>
        <Text style={{ color: c.muted, fontSize: 11, marginTop: 4, marginBottom: 12 }}>How would you like to meet your doctor?</Text>
        <View style={{ flexDirection: "row", gap: 9 }}>
          {(["In person", "Video visit"] as const).map((type) => <Pressable key={type} onPress={() => setVisitType(type)} accessibilityRole="button" accessibilityState={{ selected: visitType === type }} style={{ flex: 1, borderRadius: 12, padding: 12, backgroundColor: visitType === type ? c.mint : c.pale, borderWidth: 1, borderColor: visitType === type ? c.teal : c.line, flexDirection: "row", alignItems: "center", justifyContent: "center" }}><Ionicons name={type === "In person" ? "business-outline" : "videocam-outline"} size={17} color={c.teal} /><Text style={{ color: c.ink, fontSize: 11, fontWeight: "700", marginLeft: 6 }}>{type}</Text></Pressable>)}
        </View>
      </View>

      <View style={{ backgroundColor: c.white, borderRadius: 17, padding: 15, borderWidth: 1, borderColor: c.line, marginBottom: 13 }}>
        <Text style={{ color: c.ink, fontSize: 15, fontWeight: "800" }}>Select date</Text>
        <Text style={{ color: c.muted, fontSize: 11, marginTop: 4, marginBottom: 13 }}>Choose a day that works for you.</Text>
        <View style={{ flexDirection: "row", gap: 7 }}>
          {dayOptions.map((date) => {
            const key = dateKey(date), selected = key === selectedDate;
            return <Pressable key={key} onPress={() => { setSelectedDate(key); setSelectedTime(""); setSlots([]); setLoadingSlots(true); }} accessibilityRole="button" accessibilityState={{ selected }} style={{ flex: 1, borderRadius: 11, paddingVertical: 10, alignItems: "center", backgroundColor: selected ? c.teal : c.pale, borderWidth: 1, borderColor: selected ? c.teal : c.line }}>
              <Text style={{ color: selected ? "#D6F1E8" : c.muted, fontSize: 9, fontWeight: "700" }}>{date.toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" })}</Text>
              <Text style={{ color: selected ? c.white : c.ink, fontSize: 17, fontWeight: "800", marginTop: 4 }}>{date.toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" })}</Text>
            </Pressable>;
          })}
        </View>
      </View>

      <View style={{ backgroundColor: c.white, borderRadius: 17, padding: 15, borderWidth: 1, borderColor: c.line }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><Text style={{ color: c.ink, fontSize: 15, fontWeight: "800" }}>Available times</Text><Text style={{ color: c.muted, fontSize: 10 }}>{selectedDate}</Text></View>
        {!selectedDoctorId ? <Text style={{ color: c.muted, fontSize: 12, marginTop: 14 }}>Select a specialist to see available times.</Text> : loadingSlots ? <ActivityIndicator color={c.teal} style={{ marginVertical: 20 }} /> : slots.length === 0 ? <Text style={{ color: c.muted, fontSize: 12, marginTop: 14 }}>No available times for this day. Try another date.</Text> : (["morning", "afternoon", "evening"] as const).map((period) => groupedSlots[period].length ? <View key={period} style={{ marginTop: 13 }}>
          <Text style={{ color: c.muted, fontSize: 11, fontWeight: "700", textTransform: "capitalize", marginBottom: 8 }}>{period}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {groupedSlots[period].map((time) => <Pressable key={time} onPress={() => setSelectedTime(time)} accessibilityRole="button" accessibilityState={{ selected: selectedTime === time }} style={{ minWidth: "29%", paddingVertical: 10, paddingHorizontal: 9, alignItems: "center", borderRadius: 10, backgroundColor: selectedTime === time ? c.teal : c.pale, borderWidth: 1, borderColor: selectedTime === time ? c.teal : c.line }}><Text style={{ color: selectedTime === time ? c.white : c.ink, fontSize: 11, fontWeight: "700" }}>{prettyTime(time)}</Text></Pressable>)}
          </View>
        </View> : null)}
      </View>
      <Pressable onPress={bookVisit} disabled={submitting || !selectedDoctor || !selectedTime} accessibilityRole="button" accessibilityState={{ disabled: submitting || !selectedDoctor || !selectedTime }} style={{ backgroundColor: submitting || !selectedDoctor || !selectedTime ? "#9BBEB3" : c.teal, borderRadius: 13, paddingVertical: 15, marginTop: 17, flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
        {submitting ? <ActivityIndicator color={c.white} /> : <><Text style={{ color: c.white, fontSize: 13, fontWeight: "800" }}>Confirm visit</Text><Ionicons name="arrow-forward" size={17} color={c.white} style={{ marginLeft: 9 }} /></>}
      </Pressable>
      <Text style={{ color: c.muted, fontSize: 10, textAlign: "center", marginTop: 10 }}>Your booking will appear in your visit records after it is completed or cancelled.</Text>
    </ScrollView>
    <ConfirmationDialog visible={dialogVisible} title="Visit booked" message="Would you like a reminder 10 minutes before your visit?" confirmText="Set reminder" confirmColor={c.teal} onCancel={() => { setDialogVisible(false); router.replace("/(patient-tabs)/index"); }} onConfirm={async () => { try { await scheduleReminderNotification(reminder); } catch (error: any) { console.warn("Unable to schedule reminder:", error?.message || "unknown error"); } setDialogVisible(false); router.replace("/(patient-tabs)/index"); }} />
  </View>;
}
