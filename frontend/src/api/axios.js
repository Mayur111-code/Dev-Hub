import axios from "axios";

const configuredUrl = import.meta.env.VITE_API_URL?.trim();
const baseURL = configuredUrl || "https://dev-hub-16hk.onrender.com/api";

const API = axios.create({
  baseURL: baseURL.replace(/\/$/, ""),
  timeout: 20_000,
  headers: { Accept: "application/json" },
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";

    if (
      status === 401 &&
      !url.startsWith("/auth/login") &&
      !url.startsWith("/auth/register") &&
      localStorage.getItem("token")
    ) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new CustomEvent("devhub:unauthorized"));
    }

    return Promise.reject(error);
  }
);

export default API;
