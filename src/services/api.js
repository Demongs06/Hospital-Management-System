import axios from "axios";
import { getToken } from "../storage/authStorage";

const baseURL = (
  process.env.EXPO_PUBLIC_API_URL || "https://hospital-backend-k6pl.onrender.com"
).trim().replace(/\/+$/, "");

if (!/^https:\/\//i.test(baseURL) && !/^http:\/\/localhost(?::\d+)?$/i.test(baseURL)) {
  throw new Error("EXPO_PUBLIC_API_URL must use HTTPS (localhost is allowed for development).");
}

const api = axios.create({
  baseURL,
  timeout: 15000,
});

api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers.Authorization = "Bearer " + token;
  }
  return config;
});

export default api;
