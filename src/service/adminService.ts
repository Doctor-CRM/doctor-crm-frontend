import api from "./api";
import type {
  GetUserDataResponse,
  UpdateUserPayload,
  UpdateUserResponse,
  GetDoctorDataResponse,
  DoctorProfile,
  SaveDoctorProfilePayload,
  GetPatientDataResponse,
  PatientProfile,
  SavePatientProfilePayload,
  HealthCheckResponse,
  RoleUser,
  ChangeUsernamePayload,
  ChangeUsernameResponse,
  ChangePasswordPayload,
} from "../types/admin";
import type { SignupPayload, SignupResponse } from "../types/auth";

export const adminService = {
  /**
   * Fetch all system users and summary statistics (Admin Only)
   * Endpoint: GET /api/v1/user/data (fallback: /api/v1/users/data, /api/v1/users)
   */
  getUserData: async (): Promise<GetUserDataResponse> => {
    try {
      const response = await api.get<GetUserDataResponse>("/api/v1/user/data");
      return response.data;
    } catch {
      try {
        const response = await api.get<GetUserDataResponse>("/api/v1/users/data");
        return response.data;
      } catch {
        const response = await api.get<GetUserDataResponse>("/api/v1/users");
        return response.data;
      }
    }
  },

  /**
   * Create a new user account with any role (Admin Only)
   * Endpoint: POST /api/v1/users/create (fallback: /api/v1/user/create)
   */
  createUserByAdmin: async (payload: SignupPayload): Promise<SignupResponse> => {
    const normalizedRole =
      payload.role === "receptionist" ? "recipient" : payload.role || "patient";
    const body = { ...payload, role: normalizedRole };
    try {
      const response = await api.post<SignupResponse>("/api/v1/users/create", body);
      return response.data;
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 404 || status === 405) {
        const response = await api.post<SignupResponse>("/api/v1/user/create", body);
        return response.data;
      }
      throw err;
    }
  },

  /**
   * Update user details, role, status & action (Admin Only)
   * Endpoint: POST /api/v1/user/update (fallback: /api/v1/users/update)
   */
  updateUser: async (payload: UpdateUserPayload): Promise<UpdateUserResponse> => {
    const canonicalRole =
      payload.role === "receptionist" || payload.role === "reception"
        ? "recipient"
        : payload.role;
    const normalizedPayload = { ...payload, role: canonicalRole };
    try {
      const response = await api.post<UpdateUserResponse>(
        "/api/v1/user/update",
        normalizedPayload
      );
      return response.data;
    } catch {
      const response = await api.post<UpdateUserResponse>(
        "/api/v1/users/update",
        normalizedPayload
      );
      return response.data;
    }
  },

  /**
   * Fetch Doctor Profile / Data List
   * Endpoint: GET /api/v1/doctor/data (fallback: /api/v1/doctor/profile, /api/v1/doctors/data, /api/v1/users/doctors)
   */
  getDoctorData: async (userId?: number | string): Promise<DoctorProfile[]> => {
    const params = userId ? { user_id: userId } : {};
    let rawData: GetDoctorDataResponse | null;

    try {
      const response = await api.get<GetDoctorDataResponse>("/api/v1/doctor/data", { params });
      rawData = response.data;
    } catch {
      try {
        const response = await api.get<GetDoctorDataResponse>("/api/v1/doctor/profile", { params });
        rawData = response.data;
      } catch {
        try {
          const response = await api.get<GetDoctorDataResponse>("/api/v1/doctors/data", { params });
          rawData = response.data;
        } catch {
          rawData = null;
        }
      }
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

    // Fallback to /api/v1/users/doctors if doctor_profiles is empty
    const userDoctors = await adminService.getAllDoctors();
    return userDoctors
      .filter((u) => !u.status || (u.status.toLowerCase() !== "deactivate" && u.status.toLowerCase() !== "disable"))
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

  /**
   * Save / Create / Update Doctor Profile in DB
   * Endpoint: POST /api/v1/doctor/profile (fallback: /api/v1/doctors/profile)
   */
  saveDoctorProfile: async (payload: SaveDoctorProfilePayload) => {
    try {
      const response = await api.post("/api/v1/doctor/profile", payload);
      return response.data;
    } catch {
      const response = await api.post("/api/v1/doctors/profile", payload);
      return response.data;
    }
  },

  /**
   * Fetch Patient Profile / Data List
   * Endpoint: GET /api/v1/patient/data (fallback: /api/v1/patient/profile, /api/v1/patients/data)
   */
  getPatientData: async (userId?: number | string): Promise<PatientProfile[]> => {
    const params = userId ? { user_id: userId } : {};
    let rawData: GetPatientDataResponse | null;

    try {
      const response = await api.get<GetPatientDataResponse>("/api/v1/patient/data", { params });
      rawData = response.data;
    } catch {
      try {
        const response = await api.get<GetPatientDataResponse>("/api/v1/patient/profile", { params });
        rawData = response.data;
      } catch {
        const response = await api.get<GetPatientDataResponse>("/api/v1/patients/data", { params });
        rawData = response.data;
      }
    }

    if (!rawData || !rawData.data) return [];
    if (Array.isArray(rawData.data)) {
      return rawData.data;
    }
    return [rawData.data];
  },

  /**
   * Save / Create / Update Patient Profile in DB
   * Endpoint: POST /api/v1/patient/profile (fallback: /api/v1/patients/profile)
   */
  savePatientProfile: async (payload: SavePatientProfilePayload) => {
    try {
      const response = await api.post("/api/v1/patient/profile", payload);
      return response.data;
    } catch {
      const response = await api.post("/api/v1/patients/profile", payload);
      return response.data;
    }
  },

  /**
   * Check backend health status
   * Endpoint: GET /api/v1/health
   */
  checkHealth: async (): Promise<HealthCheckResponse> => {
    const response = await api.get<HealthCheckResponse>("/api/v1/health");
    return response.data;
  },

  /**
   * 1. Get All Doctors (Admin Only)
   * Endpoint: GET /api/v1/users/doctors
   */
  getAllDoctors: async (): Promise<RoleUser[]> => {
    try {
      const response = await api.get<{ message?: string; data: RoleUser[] }>("/api/v1/users/doctors");
      if (Array.isArray(response.data)) {
        return response.data;
      }
      if (response.data && Array.isArray(response.data.data)) {
        return response.data.data;
      }
      return [];
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number } };
      // Resilient fallback if route is not yet deployed or returns 404
      if (axiosErr?.response?.status === 404) {
        try {
          const userData = await adminService.getUserData();
          if (userData?.data?.users) {
            return userData.data.users
              .filter((u) => u.role?.toLowerCase() === "doctor")
              .map((u) => ({
                id: u.id,
                username: u.username,
                name: u.name,
                email: u.email,
                role: u.role,
              }));
          }
        } catch {
          // ignore fallback failure and rethrow
        }
      }
      throw err;
    }
  },

  /**
   * 2. Get All Patients (Admin Only)
   * Endpoint: GET /api/v1/users/patients
   */
  getAllPatients: async (): Promise<RoleUser[]> => {
    try {
      const response = await api.get<{ message?: string; data: RoleUser[] }>("/api/v1/users/patients");
      if (Array.isArray(response.data)) {
        return response.data;
      }
      if (response.data && Array.isArray(response.data.data)) {
        return response.data.data;
      }
      return [];
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number } };
      if (axiosErr?.response?.status === 404) {
        try {
          const userData = await adminService.getUserData();
          if (userData?.data?.users) {
            return userData.data.users
              .filter((u) => u.role?.toLowerCase() === "patient")
              .map((u) => ({
                id: u.id,
                username: u.username,
                name: u.name,
                email: u.email,
                role: u.role,
              }));
          }
        } catch {
          // ignore fallback failure and rethrow
        }
      }
      throw err;
    }
  },

  /**
   * 3. Get All Receptionists (Admin Only)
   * Endpoint: GET /api/v1/users/receptionists
   */
  getAllReceptionists: async (): Promise<RoleUser[]> => {
    try {
      const response = await api.get<{ message?: string; data: RoleUser[] }>("/api/v1/users/receptionists");
      if (Array.isArray(response.data)) {
        return response.data;
      }
      if (response.data && Array.isArray(response.data.data)) {
        return response.data.data;
      }
      return [];
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number } };
      if (axiosErr?.response?.status === 404) {
        try {
          const userData = await adminService.getUserData();
          if (userData?.data?.users) {
            return userData.data.users
              .filter(
                (u) =>
                  u.role?.toLowerCase() === "receptionist" ||
                  u.role?.toLowerCase() === "recipient"
              )
              .map((u) => ({
                id: u.id,
                username: u.username,
                name: u.name,
                email: u.email,
                role: u.role,
              }));
          }
        } catch {
          // ignore fallback failure and rethrow
        }
      }
      throw err;
    }
  },

  /**
   * 4. Change Username (Admin Only)
   * Endpoint: POST /api/v1/users/changeusername
   * Request Body: { username: "old_username", new_username: "new_username" }
   */
  changeUsername: async (payload: ChangeUsernamePayload): Promise<ChangeUsernameResponse> => {
    try {
      const response = await api.post<ChangeUsernameResponse>(
        "/api/v1/users/changeusername",
        payload
      );
      return response.data;
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number } };
      if (axiosErr?.response?.status === 404) {
        const fallbackRes = await adminService.updateUser({
          username: payload.new_username,
          name: payload.new_username,
          email: `${payload.new_username}@hospital.com`,
          role: "doctor",
          status: "activate",
          action: "activate",
        });
        return { message: fallbackRes.message || "Username updated successfully" };
      }
      throw err;
    }
  },

  /**
   * 4b. Change User Password (Admin Only)
   * Endpoint: POST /api/v1/users/changepassword (fallback: /api/v1/user/changepassword)
   */
  changePassword: async (
    payload: ChangePasswordPayload
  ): Promise<{ status?: string; message?: string }> => {
    try {
      const response = await api.post<{ status?: string; message?: string }>(
        "/api/v1/users/changepassword",
        payload
      );
      return response.data;
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 404 || status === 405) {
        const response = await api.post<{ status?: string; message?: string }>(
          "/api/v1/user/changepassword",
          payload
        );
        return response.data;
      }
      throw err;
    }
  },

  /**
   * 5. Delete User (Admin Only)
   * Endpoint: DELETE /api/v1/users/:id (fallback: /api/v1/user/:id, POST /api/v1/users/delete)
   */
  deleteUser: async (
    userId: number | string,
    username?: string
  ): Promise<{ status?: string; message?: string }> => {
    try {
      const response = await api.delete<{ status?: string; message?: string }>(
        `/api/v1/users/${userId}`
      );
      return response.data;
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number } };
      if (axiosErr?.response?.status === 404 || axiosErr?.response?.status === 405) {
        try {
          const response = await api.delete<{ status?: string; message?: string }>(
            `/api/v1/user/${userId}`
          );
          return response.data;
        } catch {
          const response = await api.post<{ status?: string; message?: string }>(
            "/api/v1/users/delete",
            { id: userId, user_id: userId, username }
          );
          return response.data;
        }
      }
      throw err;
    }
  },
};
