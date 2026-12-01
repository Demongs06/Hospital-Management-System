import "react-native-get-random-values";

import { Stack } from "expo-router";

import { useEffect } from "react";

import { requestNotificationPermission } from "@/services/notificationService";

import * as Updates from "expo-updates";

import NetInfo from "@react-native-community/netinfo";

import { syncOfflineQueue } from "@/services/syncService";

import Toast from "react-native-toast-message";

import { toastConfig } from "@/components/AppToast";

import { Provider as PaperProvider } from "react-native-paper";

export default function RootLayout() {
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected) {
        syncOfflineQueue();
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    async function checkUpdate() {
      if (!Updates.isEnabled) return;

      try {
        const update = await Updates.checkForUpdateAsync();
        if (update.isAvailable) {
          await Updates.fetchUpdateAsync();
          await Updates.reloadAsync();
        }
      } catch (error) {
        console.warn("OTA update check failed:", error);
      }
    }

    checkUpdate();
  }, []);

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  return (
    <PaperProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />

      <Toast config={toastConfig} />
    </PaperProvider>
  );
}
