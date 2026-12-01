import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "token";
const USER_KEY = "user";

export async function saveSession(token, user) {
  if (typeof token !== "string" || !token || !user || typeof user !== "object") {
    throw new Error("Invalid authentication session.");
  }

  await SecureStore.setItemAsync(TOKEN_KEY, token);
  try {
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY, "offline_queue"]);
  } catch (error) {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    throw error;
  }
}

export async function getToken() {
  const secureToken = await SecureStore.getItemAsync(TOKEN_KEY);
  if (secureToken) return secureToken;

  const legacyToken = await AsyncStorage.getItem(TOKEN_KEY);
  if (!legacyToken) return null;

  await SecureStore.setItemAsync(TOKEN_KEY, legacyToken);
  await AsyncStorage.removeItem(TOKEN_KEY);
  return legacyToken;
}

export async function getUser() {
  const secureUser = await SecureStore.getItemAsync(USER_KEY);
  if (secureUser) return JSON.parse(secureUser);

  const legacyUser = await AsyncStorage.getItem(USER_KEY);
  if (!legacyUser) return null;

  let user;
  try {
    user = JSON.parse(legacyUser);
  } catch {
    await AsyncStorage.removeItem(USER_KEY);
    return null;
  }

  await SecureStore.setItemAsync(USER_KEY, legacyUser);
  await AsyncStorage.removeItem(USER_KEY);
  return user;
}

export async function logout() {
  try {
    await Promise.all([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(USER_KEY),
    ]);
  } finally {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY, "offline_queue"]);
  }
}
