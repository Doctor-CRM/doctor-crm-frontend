import httpClient from "@/core/api/httpClient";
import type {
  LoginPayload,
  LoginResponse,
  SignupPayload,
  SignupResponse,
  User,
  UserRole,
} from "@/shared/types/auth";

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
  login: async (payload: LoginPayload): Promise<LoginResponse> => {
    const response = await httpClient.post<LoginResponse>("/api/v1/users/login", payload);
    return response.data;
  },

  getMe: async (): Promise<CurrentUserResponse> => {
    const response = await httpClient.get<CurrentUserResponse>("/api/v1/users/me");
    return response.data;
  },

  /**
   * Public self-registration is locked to the default Patient role.
   */
  signup: async (payload: SignupPayload): Promise<SignupResponse> => {
    const response = await httpClient.post<SignupResponse>("/api/v1/users/signup", {
      ...payload,
      role: "patient",
    });
    return response.data;
  },

  forgotPassword: async (payload: ForgotPasswordPayload): Promise<ForgotPasswordResponse> => {
    const response = await httpClient.post<ForgotPasswordResponse>(
      "/api/v1/users/forgot-password",
      payload
    );
    return response.data;
  },
};
