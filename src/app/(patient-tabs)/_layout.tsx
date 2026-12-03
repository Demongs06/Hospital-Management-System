import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

const active = "#087C69";
const inactive = "#718887";

export default function PatientsTabsLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: active,
      tabBarInactiveTintColor: inactive,
      tabBarStyle: { backgroundColor: "#FFFFFF", borderTopColor: "#E0EAE6", borderTopWidth: 1, height: 76, paddingTop: 8, paddingBottom: 10, elevation: 0 },
      tabBarLabelStyle: { fontSize: 11, fontWeight: "600", marginTop: 2 },
    }}>
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "home" : "home-outline"} size={size} color={color} /> }} />
      <Tabs.Screen name="find-care" options={{ title: "Find care", tabBarIcon: ({ color, size }) => <Ionicons name="search-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="add-appointment" options={{ title: "Visits", tabBarIcon: ({ color, size }) => <Ionicons name="calendar-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="records" options={{ title: "Records", tabBarIcon: ({ color, size }) => <Ionicons name="document-text-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="appointments" options={{ href: null }} />
      <Tabs.Screen name="profile" options={{ href: null }} />
    </Tabs>
  );
}
