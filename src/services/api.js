import axios from "axios";

const api = axios.create({
  baseURL: "https://hospital-backend-k6pl.onrender.com",
  timeout: 10000,
});

api.interceptors.request.use(async (config) => {
  const AsyncStorage =
    require("@react-native-async-storage/async-storage").default;

  const token = await AsyncStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

console.log("api url", process.env.EXPO_PUBLIC_API_URL);

export default api;
