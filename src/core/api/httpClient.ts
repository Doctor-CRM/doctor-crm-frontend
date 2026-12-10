import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { env } from "@/config/env";
import { useAuthStore } from "@/core/auth/useAuthStore";

const httpClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 45000,
  headers: {
    "Content-Type": "application/json",
  },
});

httpClient.interceptors.request.use(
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
  (error: Error) => Promise.reject(error)
);

httpClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; error?: string }>) => {
    const requestUrl = error.config?.url || "";
    const isAuthEndpoint =
      requestUrl.includes("/users/login") || requestUrl.includes("/users/signup");

    if (error.response?.status === 401 && !isAuthEndpoint) {
      useAuthStore.getState().logout();
      if (typeof window !== "undefined" && window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Normalizes API, network, or runtime errors into user-facing English messages.
 */
export const getApiErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.message) return error.response.data.message;
    if (error.response?.data?.error) return error.response.data.error;
    if (error.code === "ECONNABORTED") {
      return "Request timed out. Please check your network connection and try again.";
    }
    if (!error.response) {
      return "Unable to connect to backend server. Please verify the server is running.";
    }
    return `Server error (${error.response.status}). Please try again later.`;
  }

  if (error instanceof Error) return error.message;
  return "An unexpected error occurred. Please try again.";
};

export default httpClient;
