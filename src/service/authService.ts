import api from "./api";
import type {
  LoginPayload,
  LoginResponse,
  SignupPayload,
  SignupResponse,
  User,
  UserRole,
} from "../types/auth";

export interface ForgotPasswordPayload {
  role: UserRole | string;
  name: string;
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
  success?: boolean;
}

export interface CurrentUserResponse {
  status?: string;
  token?: string;
  data?: User;
}

export const authService = {
  /**
   * Login user with username & password
   */
  login: async (payload: LoginPayload): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>(
      "/api/v1/users/login",
      payload
    );
    return response.data;
  },

  /**
   * Fetch live session user & authoritative role from DB
   */
  getMe: async (): Promise<CurrentUserResponse> => {
    const response = await api.get<CurrentUserResponse>("/api/v1/users/me");
    return response.data;
  },

  /**
   * Register new patient account (public signup always defaults to patient)
   */
  signup: async (payload: SignupPayload): Promise<SignupResponse> => {
    const response = await api.post<SignupResponse>(
      "/api/v1/users/signup",
      { ...payload, role: "patient" }
    );
    return response.data;
  },

  /**
   * Forgot Username / Password recovery request with role, name, and email
   */
  forgotPassword: async (
    payload: ForgotPasswordPayload
  ): Promise<ForgotPasswordResponse> => {
    const response = await api.post<ForgotPasswordResponse>(
      "/api/v1/users/forgot-password",
      payload
    );
    return response.data;
  },
};
