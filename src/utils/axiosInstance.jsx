// src/utils/axiosInstance.js
import axios from "axios";

const apiUrl = import.meta.env.VITE_API_URL;
const baseURL = apiUrl || (import.meta.env.DEV ? "http://localhost:94/api" : undefined);
if (!baseURL) throw new Error("Missing API configuration.");

const axiosInstance = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor: adds token
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default axiosInstance;
