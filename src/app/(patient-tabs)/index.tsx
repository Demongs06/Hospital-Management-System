import {
  View,
  ScrollView,
  ActivityIndicator,
  Text,
  Pressable,
} from "react-native";

import { useState, useCallback, useRef } from "react";

import { useFocusEffect, router } from "expo-router";

import { Ionicons } from "@expo/vector-icons";

import ScreenTitle from "@/components/ScreenTitle";

import DashboardCard from "@/components/DashboardCard";

import Section from "@/components/Section";

import {
  getAppointments,
  updateAppointment,
} from "@/services/appointmentService";

import { getUser } from "@/storage/authStorage";

import { getPatients } from "@/services/patientService";

import CustomButton from "@/components/CustomButton";

import { showSuccess, showError } from "@/services/toastService";

import ConfirmationDialog from "@/components/ConfirmationDialog";

export default function PatientDashboard() {
  const [user, setUser] = useState(null);
  const scrollRef = useRef<ScrollView | null>(null);

  const [appointments, setAppointments] = useState([]);

  const [admission, setAdmission] = useState(null);

  const [dialogVisible, setDialogVisible] = useState(false);

  const [stats, setStats] = useState({
    scheduled: 0,
    completed: 0,
    cancelled: 0,
  });

  const [nextAppointment, setNextAppointment] = useState(null);

  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, []),
  );

  async function loadDashboard() {
    try {
      setLoading(true);

      const currentUser = await getUser();

      setUser(currentUser);

      const [allAppointments, patientRecords] = await Promise.all([getAppointments(), getPatients()]);

      setAdmission(patientRecords.find((patient) => patient.status === "Admitted") || null);

      const myAppointments = allAppointments.filter(
        (item) => item.patientUserId === currentUser.patientUserId,
      );

      setAppointments(myAppointments);

      const appointmentDateTime = (item) =>
        new Date(item.date + "T" + item.time + ":00+05:30").getTime();

      const upcomingAppointments = myAppointments.filter(
        (item) =>
          item.status === "Scheduled" && appointmentDateTime(item) > Date.now(),
      );

      upcomingAppointments.sort(
        (a, b) => appointmentDateTime(a) - appointmentDateTime(b),
      );

      setNextAppointment(upcomingAppointments[0] || null);

      setStats({
        scheduled: upcomingAppointments.length,

        completed: myAppointments.filter((item) => item.status === "Completed")
          .length,

        cancelled: myAppointments.filter((item) => item.status === "Cancelled")
          .length,
      });
    } catch (error) {
      console.warn("Request failed:", error?.response?.status || "network error");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" />
      </View>
    );
  }

  async function handleCancelAppointment() {
    if (!nextAppointment) {
      return;
    }

    const appointmentDateTime = new Date(
      `${nextAppointment.date}T${nextAppointment.time}`,
    );

    const now = new Date();

    const diffHours = (appointmentDateTime - now) / (1000 * 60 * 60);

    if (diffHours < 3) {
      showError(
        "Appointments cannot be cancelled within 3 hours of the scheduled time.",
      );

      return;
    }

    setDialogVisible(true);
  }

  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening";
  const formatDate = (value) => {
    if (!value) return "";
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" });
  };
  const actionTile = (icon, label, onPress) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ flex: 1, minHeight: 102, backgroundColor: "#FFFFFF", borderRadius: 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 4, marginHorizontal: 4 }}>
      <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: "#E2F2EE", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>
        <Ionicons name={icon} size={21} color="#008F83" />
      </View>
      <Text style={{ color: "#183D3E", fontSize: 12, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#F4F7F6" }}>
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 18, paddingBottom: 32 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#008F83", fontSize: 11, fontWeight: "800", letterSpacing: 1.1 }}>HARBOR HEALTH</Text>
            <Text style={{ color: "#183D3E", fontSize: 25, lineHeight: 32, fontWeight: "700", marginTop: 9 }}>{greeting}, {user?.name?.split(" ")[0] || "there"}</Text>
            <Text style={{ color: "#718887", fontSize: 14, marginTop: 4 }}>Your care, all in one place.</Text>
          </View>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", marginLeft: 10 }}>
            <Ionicons name="notifications-outline" size={21} color="#183D3E" />
          </View>
        </View>

        <View style={{ backgroundColor: "#183F40", borderRadius: 22, padding: 20, marginBottom: 25 }}>
          <Text style={{ color: "#B9D9D3", fontSize: 10, fontWeight: "800", letterSpacing: 0.7 }}>YOUR NEXT VISIT</Text>
          {nextAppointment ? (
            <>
              <Text style={{ color: "#FFFFFF", fontSize: 23, fontWeight: "700", marginTop: 12 }}>Dr. {nextAppointment.doctor}</Text>
              <Text style={{ color: "#C1D6D3", fontSize: 13, marginTop: 5 }}>Upcoming consultation</Text>
              <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", marginTop: 17 }}>
                <Ionicons name="calendar-outline" size={17} color="#C1E1DA" />
                <Text style={{ color: "#FFFFFF", fontSize: 13, marginLeft: 8, marginRight: 18 }}>{formatDate(nextAppointment.date)}</Text>
                <Ionicons name="time-outline" size={17} color="#C1E1DA" />
                <Text style={{ color: "#FFFFFF", fontSize: 13, marginLeft: 8 }}>{nextAppointment.time}</Text>
              </View>
              <Pressable onPress={() => scrollRef.current?.scrollToEnd({ animated: true })} accessibilityRole="button" style={{ backgroundColor: "#DDF1EB", borderRadius: 12, minHeight: 42, paddingHorizontal: 14, marginTop: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ color: "#183F40", fontWeight: "700", fontSize: 13 }}>View appointment</Text>
                <Ionicons name="arrow-forward" size={19} color="#183F40" />
              </Pressable>
              <Pressable onPress={handleCancelAppointment} accessibilityRole="button" style={{ alignSelf: "flex-start", paddingVertical: 10, paddingHorizontal: 2, marginTop: 6 }}>
                <Text style={{ color: "#D5E7E3", fontSize: 12, fontWeight: "600" }}>Cancel appointment</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={{ color: "#FFFFFF", fontSize: 20, fontWeight: "700", marginTop: 12 }}>No upcoming visits</Text>
              <Text style={{ color: "#C1D6D3", fontSize: 13, marginTop: 6, lineHeight: 19 }}>Book an appointment and your next visit will appear here.</Text>
              <Pressable onPress={() => router.push("/(patient-tabs)/add-appointment")} accessibilityRole="button" style={{ backgroundColor: "#DDF1EB", borderRadius: 12, minHeight: 42, paddingHorizontal: 14, marginTop: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ color: "#183F40", fontWeight: "700", fontSize: 13 }}>Book an appointment</Text>
                <Ionicons name="arrow-forward" size={19} color="#183F40" />
              </Pressable>
            </>
          )}
        </View>

        <Text style={{ color: "#183D3E", fontSize: 20, fontWeight: "700", marginBottom: 14 }}>How can we help?</Text>
        <View style={{ flexDirection: "row", marginHorizontal: -4, marginBottom: 26 }}>
          {actionTile("search-outline", "Find a doctor", () => router.push("/(patient-tabs)/add-appointment"))}
          {actionTile("calendar-outline", "Appointments", () => scrollRef.current?.scrollToEnd({ animated: true }))}
          {actionTile("person-outline", "My profile", () => router.push("/(patient-tabs)/profile"))}
        </View>

        <Text style={{ color: "#183D3E", fontSize: 20, fontWeight: "700", marginBottom: 14 }}>Your health hub</Text>
        <Pressable onPress={() => scrollRef.current?.scrollToEnd({ animated: true })} accessibilityRole="button" style={{ backgroundColor: "#FFFFFF", borderRadius: 18, padding: 14, flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
          <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: "#EDF0FC", alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="document-text-outline" size={23} color="#536FCE" />
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={{ color: "#183D3E", fontSize: 14, fontWeight: "700" }}>Your records, connected</Text>
            <Text style={{ color: "#718887", fontSize: 11, marginTop: 5 }}>Appointments, admission & visit history</Text>
          </View>
          <Ionicons name="chevron-forward" size={19} color="#718887" />
        </Pressable>

        <View style={{ backgroundColor: "#E2F2EE", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, flexDirection: "row", alignItems: "center", marginBottom: 25 }}>
          <Ionicons name="heart-outline" size={23} color="#008F83" />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: "#183D3E", fontSize: 12, fontWeight: "700" }}>Need a hand?</Text>
            <Text style={{ color: "#718887", fontSize: 11, marginTop: 3 }}>Our care team is here for you.</Text>
          </View>
          <Text style={{ color: "#008F83", fontSize: 12, fontWeight: "700" }}>Get help</Text>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <Text style={{ color: "#183D3E", fontSize: 20, fontWeight: "700" }}>Your appointments</Text>
          <Text style={{ color: "#718887", fontSize: 11 }}>{appointments.length} total</Text>
        </View>
        <View style={{ flexDirection: "row", marginBottom: 18 }}>
          {[
            { label: "Upcoming", count: stats.scheduled, color: "#008F83" },
            { label: "Completed", count: stats.completed, color: "#39866C" },
            { label: "Cancelled", count: stats.cancelled, color: "#B66B68" },
          ].map((item, index) => (
            <View key={item.label} style={{ flex: 1, backgroundColor: "#FFFFFF", borderRadius: 14, paddingVertical: 13, paddingHorizontal: 9, marginRight: index === 2 ? 0 : 8 }}>
              <Text style={{ color: item.color, fontSize: 20, fontWeight: "700" }}>{item.count}</Text>
              <Text style={{ color: "#718887", fontSize: 10, marginTop: 4 }}>{item.label}</Text>
            </View>
          ))}
        </View>

        <Text style={{ color: "#183D3E", fontSize: 16, fontWeight: "700", marginBottom: 11 }}>Current admission</Text>
        {admission ? (
          <View style={{ backgroundColor: "#FFFFFF", borderRadius: 17, padding: 16, marginBottom: 18, borderLeftWidth: 4, borderLeftColor: "#39866C" }}>
            <Text style={{ color: "#183D3E", fontSize: 16, fontWeight: "700" }}>You are currently admitted</Text>
            <Text style={{ color: "#536C6B", fontSize: 13, marginTop: 10 }}>Room: {admission.roomNo} ({admission.roomType})</Text>
            {admission.bedNo ? <Text style={{ color: "#536C6B", fontSize: 13, marginTop: 5 }}>Bed: {admission.bedNo}</Text> : null}
            <Text style={{ color: "#536C6B", fontSize: 13, marginTop: 5 }}>Doctor: Dr. {admission.doctorName}</Text>
            <Text style={{ color: "#718887", fontSize: 12, marginTop: 5 }}>Admission date: {admission.admissionDate}</Text>
          </View>
        ) : (
          <View style={{ backgroundColor: "#FFFFFF", borderRadius: 16, padding: 15, marginBottom: 18 }}>
            <Text style={{ color: "#718887", fontSize: 13 }}>You are not currently admitted.</Text>
          </View>
        )}

        <Text style={{ color: "#183D3E", fontSize: 16, fontWeight: "700", marginBottom: 11 }}>Recent appointments</Text>
        {appointments.length === 0 ? (
          <View style={{ backgroundColor: "#FFFFFF", borderRadius: 17, padding: 22, alignItems: "center", marginBottom: 15 }}>
            <Ionicons name="calendar-outline" size={32} color="#8AA5A1" />
            <Text style={{ color: "#183D3E", fontSize: 15, fontWeight: "700", marginTop: 10 }}>No appointments yet</Text>
            <Text style={{ color: "#718887", fontSize: 12, marginTop: 5, textAlign: "center" }}>Your appointment history will appear here.</Text>
          </View>
        ) : (
          [...appointments].sort((a, b) => new Date(b.date + "T" + b.time + ":00+05:30") - new Date(a.date + "T" + a.time + ":00+05:30")).slice(0, 5).map((appointment) => {
            const statusColor = appointment.status === "Scheduled" ? "#008F83" : appointment.status === "Completed" ? "#39866C" : "#B66B68";
            const statusBackground = appointment.status === "Scheduled" ? "#E2F2EE" : appointment.status === "Completed" ? "#E8F3EC" : "#F8ECEB";
            return (
              <View key={appointment.id} style={{ backgroundColor: "#FFFFFF", borderRadius: 16, padding: 15, marginBottom: 11 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={{ color: "#183D3E", fontSize: 15, fontWeight: "700", flex: 1 }}>Dr. {appointment.doctor}</Text>
                  <View style={{ backgroundColor: statusBackground, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 }}>
                    <Text style={{ color: statusColor, fontSize: 10, fontWeight: "700" }}>{appointment.status}</Text>
                  </View>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", marginTop: 10 }}>
                  <Ionicons name="calendar-outline" size={15} color="#718887" />
                  <Text style={{ color: "#718887", fontSize: 12, marginLeft: 7 }}>{formatDate(appointment.date)}</Text>
                  <Ionicons name="time-outline" size={15} color="#718887" style={{ marginLeft: 15 }} />
                  <Text style={{ color: "#718887", fontSize: 12, marginLeft: 7 }}>{appointment.time}</Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
      <ConfirmationDialog
        visible={dialogVisible}
        title="Cancel Appointment"
        message="Are you sure you want to cancel this appointment?"
        confirmText="Yes"
        confirmColor="#dc2626"
        onCancel={() => setDialogVisible(false)}
        onConfirm={async () => {
          try {
            await updateAppointment(nextAppointment.id, {
              ...nextAppointment,
              status: "Cancelled",
            });

            showSuccess("Appointment cancelled successfully.");

            setDialogVisible(false);

            await loadDashboard();
          } catch (error) {
            console.warn("Request failed:", error?.response?.status || "network error");

            showError("Failed to cancel appointment.");

            setDialogVisible(false);
          }
        }}
      />
    </View>
  );
}
