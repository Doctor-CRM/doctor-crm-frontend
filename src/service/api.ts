import axios, {
  AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";
import { useAuthStore } from "../store/useAuthStore";

// API Base URL — configured from .env or production backend URL
const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL || "https://doctor-crm-backend.vercel.app";
const BASE_URL = rawBaseUrl.replace(/\/+$/, "");

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor
// Automatically attach JWT Bearer token to every request.
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    let token = localStorage.getItem("auth_token");

    if (!token) {
      token = useAuthStore.getState().token;
      if (token) {
        localStorage.setItem("auth_token", token);
      }
    }

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error: Error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor
// Handle 401 Unauthorized globally
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; error?: string }>) => {
    const requestUrl = error.config?.url || "";
    const isAuthEndpoint =
      requestUrl.includes("/users/login") || requestUrl.includes("/users/signup");

    if (error.response?.status === 401 && !isAuthEndpoint) {
      // Clear stale/invalid session completely so user can re-authenticate cleanly
      useAuthStore.getState().logout();
      if (typeof window !== "undefined" && window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Extract a user-friendly error message
 * from API responses or runtime errors.
 */
export const getApiErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    // Backend returned a message
    if (error.response?.data?.message) {
      return error.response.data.message;
    }

    // Backend returned an error
    if (error.response?.data?.error) {
      return error.response.data.error;
    }

    // Request timeout
    if (error.code === "ECONNABORTED") {
      return "Request timed out. Please check your network connection and try again.";
    }

    // Backend unreachable
    if (!error.response) {
      return "Unable to connect to backend server. Please verify the server is running.";
    }

    // Other server errors
    return `Server error (${error.response.status}). Please try again later.`;
  }

  // Normal JavaScript Error
  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred. Please try again.";
};

export default api;
