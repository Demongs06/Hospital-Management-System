import { Redirect } from "expo-router";

export default function LegacyAppointmentsRoute() {
  return <Redirect href="/(patient-tabs)/add-appointment" />;
}
