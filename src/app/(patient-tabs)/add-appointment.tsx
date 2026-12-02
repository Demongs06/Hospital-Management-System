import { Text, View, KeyboardAvoidingView, ScrollView, Platform } from "react-native";
import NavigationHeader from "@/components/NavigationHeader";
import DynamicForm from "@/components/DynamicForm";
import { router, useLocalSearchParams } from "expo-router";
import { createAppointment, getAppointments, getAvailableAppointmentSlots } from "@/services/appointmentService";
import { nanoid } from "nanoid";
import { getDoctors } from "@/services/doctorService";
import { getUser } from "@/storage/authStorage";
import { useState, useEffect } from "react";
import { scheduleAppointmentTimeNotifications, scheduleReminderNotification } from "@/services/notificationService";
import { getPatients } from "@/services/patientService";
import { showError } from "@/services/toastService";
import ConfirmationDialog from "@/components/ConfirmationDialog";

export default function AddAppointment() {
  const { doctorId } = useLocalSearchParams<{ doctorId?: string }>();
  const [doctors, setDoctors] = useState<any[]>([]);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [appointmentReminder, setAppointmentReminder] = useState<any>(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);

  async function loadDoctors() {
    try {
      const data = await getDoctors();
      setDoctors(doctorId ? data.filter((doctor: any) => String(doctor.id) === String(doctorId)) : data);
    } catch (error: any) {
      console.warn("Unable to load doctors:", error?.response?.status || "network error");
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the loader updates state after its API request.
    void loadDoctors();
  }, [doctorId]);

  useEffect(() => {
    let active = true;
    if (!selectedDoctorId || !selectedDate) return () => { active = false; };
    getAvailableAppointmentSlots(selectedDoctorId, selectedDate)
      .then((slots) => { if (active) setAvailableSlots(slots); })
      .catch((error) => {
        if (active) {
          setAvailableSlots([]);
          showError(error?.response?.data?.message || "Unable to load available appointment times.");
        }
      });
    return () => { active = false; };
  }, [selectedDoctorId, selectedDate]);

  async function handleBookAppointment(data: any) {
    const user = await getUser();
    const [appointments, patients] = await Promise.all([getAppointments(), getPatients()]);
    const selectedDateTime = new Date(data.date + "T" + data.time);
    if ((selectedDateTime.getTime() - Date.now()) / 60000 < 30) {
      showError("Please select a future date and time.");
      return false;
    }
    const existingScheduledAppointment = appointments.find((appointment: any) => {
      if (appointment.patientUserId !== user.patientUserId || appointment.status !== "Scheduled") return false;
      return new Date(appointment.date + "T" + appointment.time + ":00+05:30").getTime() > Date.now();
    });
    if (existingScheduledAppointment) {
      showError("You already have a scheduled appointment.");
      return false;
    }
    const patientHistory = patients.filter((patient: any) => patient.patientUserId === user.patientUserId)
      .sort((a: any, b: any) => new Date(b.createdAt || b.admissionDate).getTime() - new Date(a.createdAt || a.admissionDate).getTime());
    if (patientHistory[0]?.status === "Admitted") {
      showError("You are currently admitted in the hospital. Please get discharged before booking another appointment.");
      return false;
    }
    const doctorBusy = appointments.find((appointment: any) =>
      appointment.doctorId === data.doctorId && appointment.date === data.date &&
      appointment.time === data.time && appointment.status === "Scheduled");
    if (doctorBusy) {
      showError("The selected doctor already has an appointment at this time.");
      return false;
    }
    return true;
  }

  const selectedDoctor = doctors.find((doctor) => String(doctor.id) === String(selectedDoctorId || doctorId));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "#F4F7F6" }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <NavigationHeader title="Book a visit" showBack />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingBottom: 40 }}>
        <Text style={{ color: "#008F83", fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>HARBOR HEALTH</Text>
        <Text style={{ color: "#183D3E", fontSize: 27, fontWeight: "700", marginTop: 8 }}>Book a visit</Text>
        <Text style={{ color: "#718887", fontSize: 13, marginTop: 5, marginBottom: 20 }}>A little time for your health.</Text>
        {selectedDoctor ? <View style={{ backgroundColor: "#183F40", borderRadius: 17, padding: 16, marginBottom: 16 }}>
          <Text style={{ color: "#B9D9D3", fontSize: 10, fontWeight: "800", letterSpacing: 0.8 }}>{selectedDoctor.specialization || selectedDoctor.department || "SPECIALIST"}</Text>
          <Text style={{ color: "#FFFFFF", fontSize: 19, fontWeight: "700", marginTop: 7 }}>Dr. {selectedDoctor.name}</Text>
          <Text style={{ color: "#C1D6D3", fontSize: 12, marginTop: 4 }}>{selectedDoctor.qualification || "Verified specialist"}</Text>
        </View> : null}
        <View style={{ backgroundColor: "#FFFFFF", borderRadius: 18, padding: 18, borderWidth: 1, borderColor: "#DCE7E4" }}>
          <Text style={{ color: "#183D3E", fontSize: 17, fontWeight: "700", marginBottom: 5 }}>Visit details</Text>
          <Text style={{ color: "#718887", fontSize: 12, marginBottom: 18 }}>Choose your specialist, date and available time.</Text>
          <DynamicForm
            onValuesChange={(name, value) => {
              if (name === "doctorId") setSelectedDoctorId(value);
              if (name === "date") setSelectedDate(value);
              if (name === "doctorId" || name === "date") setAvailableSlots([]);
            }}
            buttonText="Confirm appointment"
            fields={[
              { name: "doctorId", placeholder: "Select Doctor", type: "doctor-select", options: doctors },
              { name: "date", placeholder: "Appointment Date", type: "date" },
              { name: "time", placeholder: "Appointment Time", type: "appointment-time", options: availableSlots },
            ]}
            onSubmit={async (data) => {
              try {
                const currentUser = await getUser();
                if (!(await handleBookAppointment(data))) return;
                const doctor = doctors.find((item) => item.id === data.doctorId);
                if (!doctor) {
                  showError("Please select a valid doctor.");
                  return;
                }
                await createAppointment({
                  id: "APT-" + nanoid(8),
                  patientUserId: currentUser.patientUserId,
                  patient: currentUser.name,
                  patientEmail: currentUser.email,
                  age: currentUser.age,
                  gender: currentUser.gender,
                  phoneNo: currentUser.phoneNo,
                  bloodGroup: currentUser.bloodGroup,
                  photo: currentUser.photo,
                  doctor: doctor.name,
                  doctorId: doctor.id,
                  date: data.date,
                  time: data.time,
                  status: "Scheduled",
                });
                try {
                  await scheduleAppointmentTimeNotifications({ patient: currentUser.name, doctor: doctor.name, date: data.date, time: data.time });
                } catch (notificationError: any) {
                  console.warn("Local appointment notification failed:", notificationError?.message || "unknown error");
                }
                setAppointmentReminder({ ...data, doctor: doctor.name });
                setDialogVisible(true);
              } catch (error: any) {
                console.warn("Unable to book appointment:", error?.response?.status || "network error");
                showError(error?.response?.data?.message || "Unable to book appointment.");
              }
            }}
          />
        </View>
        <Text style={{ color: "#718887", fontSize: 11, textAlign: "center", marginTop: 14 }}>You can review your appointment from Visits.</Text>
      </ScrollView>
      <ConfirmationDialog
        visible={dialogVisible}
        title="Appointment booked"
        message="Would you like a reminder 10 minutes before your appointment?"
        confirmText="Yes"
        confirmColor="#008F83"
        onCancel={() => { setDialogVisible(false); router.back(); }}
        onConfirm={async () => {
          try { await scheduleReminderNotification(appointmentReminder); }
          catch (error: any) { console.warn("Unable to schedule reminder:", error?.message || "unknown error"); }
          setDialogVisible(false);
          router.back();
        }}
      />
    </KeyboardAvoidingView>
  );
}
