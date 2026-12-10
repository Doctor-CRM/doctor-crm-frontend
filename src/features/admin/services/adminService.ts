import httpClient from "@/core/api/httpClient";
import type {
  ChangePasswordPayload,
  ChangeUsernamePayload,
  ChangeUsernameResponse,
  DoctorProfile,
  GetDoctorDataResponse,
  GetPatientDataResponse,
  GetUserDataResponse,
  HealthCheckResponse,
  PatientProfile,
  RoleUser,
  SaveDoctorProfilePayload,
  SavePatientProfilePayload,
  UpdateUserPayload,
  UpdateUserResponse,
} from "@/shared/types/admin";
import type { SignupPayload, SignupResponse } from "@/shared/types/auth";

const fetchWithFallback = async <T>(
  requestFn: (path: string) => Promise<{ data: T }>,
  paths: string[]
): Promise<T> => {
  let lastError: unknown;
  for (const path of paths) {
    try {
      const response = await requestFn(path);
      return response.data;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
};

const fetchRoleDirectory = async (
  endpoint: string,
  matchRoles: string[]
): Promise<RoleUser[]> => {
  try {
    const response = await httpClient.get<{ message?: string; data: RoleUser[] } | RoleUser[]>(
      endpoint
    );
    if (Array.isArray(response.data)) return response.data;
    if (response.data && Array.isArray(response.data.data)) return response.data.data;
    return [];
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status;
    if (status === 404) {
      try {
        const userData = await adminService.getUserData();
        if (userData?.data?.users) {
          return userData.data.users
            .filter((u) => matchRoles.includes((u.role || "").toLowerCase()))
            .map((u) => ({
              id: u.id,
              username: u.username,
              name: u.name,
              email: u.email,
              role: u.role,
              status: u.status,
            }));
        }
      } catch {
        // Rethrow original endpoint error if user list fallback also fails
      }
    }
    throw err;
  }
};

export const adminService = {
  getUserData: (): Promise<GetUserDataResponse> =>
    fetchWithFallback(
      (path) => httpClient.get<GetUserDataResponse>(path),
      ["/api/v1/user/data", "/api/v1/users/data", "/api/v1/users"]
    ),

  createUserByAdmin: (payload: SignupPayload): Promise<SignupResponse> => {
    const normalizedRole =
      payload.role === "receptionist" ? "recipient" : payload.role || "patient";
    const body = { ...payload, role: normalizedRole };
    return fetchWithFallback(
      (path) => httpClient.post<SignupResponse>(path, body),
      ["/api/v1/users/create", "/api/v1/user/create"]
    );
  },

  updateUser: (payload: UpdateUserPayload): Promise<UpdateUserResponse> => {
    const canonicalRole =
      payload.role === "receptionist" || payload.role === "reception"
        ? "recipient"
        : payload.role;
    const normalizedPayload = { ...payload, role: canonicalRole };
    return fetchWithFallback(
      (path) => httpClient.post<UpdateUserResponse>(path, normalizedPayload),
      ["/api/v1/user/update", "/api/v1/users/update"]
    );
  },

  getDoctorData: async (userId?: number | string): Promise<DoctorProfile[]> => {
    const params = userId ? { user_id: userId } : {};
    let rawData: GetDoctorDataResponse | null;

    try {
      rawData = await fetchWithFallback(
        (path) => httpClient.get<GetDoctorDataResponse>(path, { params }),
        ["/api/v1/doctor/data", "/api/v1/doctor/profile", "/api/v1/doctors/data"]
      );
    } catch {
      rawData = null;
    }

    let doctors: DoctorProfile[] = [];
    if (Array.isArray(rawData)) {
      doctors = rawData;
    } else if (rawData?.data) {
      doctors = Array.isArray(rawData.data) ? rawData.data : [rawData.data];
    }

    if (doctors.length > 0 || userId) {
      return doctors;
    }

    const userDoctors = await adminService.getAllDoctors();
    return userDoctors
      .filter(
        (u) =>
          !u.status ||
          (u.status.toLowerCase() !== "deactivate" && u.status.toLowerCase() !== "disable")
      )
      .map((u) => ({
        id: u.id,
        user_id: u.id,
        doctor_name: u.name || u.username,
        experience_years: 0,
        doctor_type: "general_physician",
        consultation_fee: 0,
        doctor_abilities: "",
        availability_status: "available",
      }));
  },

  saveDoctorProfile: (payload: SaveDoctorProfilePayload) =>
    fetchWithFallback(
      (path) => httpClient.post(path, payload),
      ["/api/v1/doctor/profile", "/api/v1/doctors/profile"]
    ),

  getPatientData: async (userId?: number | string): Promise<PatientProfile[]> => {
    const params = userId ? { user_id: userId } : {};
    const rawData = await fetchWithFallback(
      (path) => httpClient.get<GetPatientDataResponse>(path, { params }),
      ["/api/v1/patient/data", "/api/v1/patient/profile", "/api/v1/patients/data"]
    );

    if (!rawData?.data) return [];
    return Array.isArray(rawData.data) ? rawData.data : [rawData.data];
  },

  savePatientProfile: (
    payload: SavePatientProfilePayload
  ): Promise<{ status?: string; message?: string; data?: PatientProfile }> =>
    fetchWithFallback(
      (path) =>
        httpClient.post<{ status?: string; message?: string; data?: PatientProfile }>(
          path,
          payload
        ),
      ["/api/v1/patient/profile", "/api/v1/patients/profile"]
    ),

  checkHealth: async (): Promise<HealthCheckResponse> => {
    const response = await httpClient.get<HealthCheckResponse>("/api/v1/health");
    return response.data;
  },

  getAllDoctors: (): Promise<RoleUser[]> =>
    fetchRoleDirectory("/api/v1/users/doctors", ["doctor"]),

  getAllPatients: (): Promise<RoleUser[]> =>
    fetchRoleDirectory("/api/v1/users/patients", ["patient"]),

  getAllReceptionists: (): Promise<RoleUser[]> =>
    fetchRoleDirectory("/api/v1/users/receptionists", ["receptionist", "recipient"]),

  changeUsername: async (payload: ChangeUsernamePayload): Promise<ChangeUsernameResponse> => {
    const response = await httpClient.post<ChangeUsernameResponse>(
      "/api/v1/users/changeusername",
      payload
    );
    return response.data;
  },

  changePassword: (
    payload: ChangePasswordPayload
  ): Promise<{ status?: string; message?: string }> =>
    fetchWithFallback(
      (path) => httpClient.post<{ status?: string; message?: string }>(path, payload),
      ["/api/v1/users/changepassword", "/api/v1/user/changepassword"]
    ),

  deleteUser: async (
    userId: number | string,
    username?: string
  ): Promise<{ status?: string; message?: string }> => {
    try {
      const response = await httpClient.delete<{ status?: string; message?: string }>(
        `/api/v1/users/${userId}`
      );
      return response.data;
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 404 || status === 405) {
        return fetchWithFallback(
          (path) =>
            path.endsWith("/delete")
              ? httpClient.post<{ status?: string; message?: string }>(path, {
                  id: userId,
                  user_id: userId,
                  username,
                })
              : httpClient.delete<{ status?: string; message?: string }>(path),
          [`/api/v1/user/${userId}`, "/api/v1/users/delete"]
        );
      }
      throw err;
    }
  },
};
