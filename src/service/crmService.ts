import api from "./api";

export interface AppointmentRecord {
  ID?: number;
  ref_id: string;
  patient_username: string;
  patient_name: string;
  doctor_name: string;
  speciality: string;
  date: string;
  time_slot: string;
  reason?: string;
  location: string;
  status: "Confirmed" | "Waiting" | "In Consultation" | "Completed" | "Cancelled";
  type?: "Follow-up" | "New Checkup" | "Emergency";
}

export interface CreateAppointmentPayload {
  patient_username?: string;
  patient_name?: string;
  doctor_name: string;
  speciality?: string;
  date: string;
  time_slot: string;
  reason?: string;
  location?: string;
  type?: string;
}

export interface PrescriptionRecord {
  ID?: number;
  rx_id: string;
  patient_username?: string;
  patient_name: string;
  doctor_username?: string;
  doctor_name: string;
  medicines: string;
  dosage: string;
  notes?: string;
  prescribed_date: string;
}

export interface CreatePrescriptionPayload {
  patient_username?: string;
  patient_name: string;
  doctor_username?: string;
  doctor_name?: string;
  medicines: string;
  dosage?: string;
  notes?: string;
}

export interface OPDTokenRecord {
  ID?: number;
  token_number: string;
  patient_name: string;
  age: number;
  gender: string;
  doctor_assigned: string;
  status: "Checked In" | "In OPD" | "Completed";
  priority: "Normal" | "Urgent";
  time_issued: string;
}

export interface CreateOPDTokenPayload {
  patient_name: string;
  age: number;
  gender: string;
  doctor_assigned: string;
  priority: "Normal" | "Urgent";
}

export interface PatientVitalRecord {
  ID?: number;
  CreatedAt?: string;
  user_id: number;
  patient_id: number;
  patient?: { patient_name?: string };
  blood_pressure: string;
  heart_rate: number;
  body_temperature: number;
  spo2: number;
  weight_kg: number;
  height_cm: number;
}

export interface CreateVitalPayload {
  user_id: number | string;
  patient_name?: string;
  blood_pressure: string;
  heart_rate: number;
  body_temperature: number;
  spo2: number;
  weight_kg?: number;
  height_cm?: number;
}

export interface PatientCaseRecord {
  ID?: number;
  CreatedAt?: string;
  user_id: number;
  patient_id: number;
  doctor_id: number;
  patient?: { patient_name?: string };
  doctor?: { doctor_name?: string };
  problem_details: string;
  test_details: string;
  patient_status: "pending" | "under_observation" | "in_treatment" | "recovered" | "critical";
}

export interface CreateCasePayload {
  user_id: number | string;
  patient_name?: string;
  doctor_user_id?: number | string;
  doctor_name?: string;
  problem_details: string;
  test_details?: string;
  patient_status?: string;
}

export interface InvoiceRecord {
  ID?: number;
  invoice_no: string;
  patient_username?: string;
  patient_name: string;
  doctor_name?: string;
  description: string;
  consultation_fee: number;
  lab_charges: number;
  total_amount: number;
  payment_status: "Pending" | "Paid";
  payment_method: string;
  billing_date: string;
}

export interface CreateInvoicePayload {
  patient_username?: string;
  patient_name: string;
  doctor_name?: string;
  description?: string;
  consultation_fee: number;
  lab_charges?: number;
  payment_method?: string;
  payment_status?: "Pending" | "Paid";
}

export const crmService = {
  getAppointments: async (params?: { patient_username?: string; doctor_name?: string }): Promise<AppointmentRecord[]> => {
    const response = await api.get<{ data: AppointmentRecord[] }>("/api/v1/appointments", { params });
    return response.data?.data || [];
  },

  createAppointment: async (payload: CreateAppointmentPayload): Promise<AppointmentRecord> => {
    const response = await api.post<{ data: AppointmentRecord }>("/api/v1/appointments", payload);
    return response.data.data;
  },

  updateAppointmentStatus: async (idOrRef: string | number, status: string): Promise<AppointmentRecord> => {
    const response = await api.patch<{ data: AppointmentRecord }>(`/api/v1/appointments/${idOrRef}/status`, { status });
    return response.data.data;
  },

  getPrescriptions: async (params?: {
    patient_username?: string;
    patient_name?: string;
    doctor_username?: string;
  }): Promise<PrescriptionRecord[]> => {
    const response = await api.get<{ data: PrescriptionRecord[] }>("/api/v1/prescriptions", { params });
    return response.data?.data || [];
  },

  createPrescription: async (payload: CreatePrescriptionPayload): Promise<PrescriptionRecord> => {
    const response = await api.post<{ data: PrescriptionRecord }>("/api/v1/prescriptions", payload);
    return response.data.data;
  },

  getOPDTokens: async (): Promise<OPDTokenRecord[]> => {
    const response = await api.get<{ data: OPDTokenRecord[] }>("/api/v1/opd-tokens");
    return response.data?.data || [];
  },

  createOPDToken: async (payload: CreateOPDTokenPayload): Promise<OPDTokenRecord> => {
    const response = await api.post<{ data: OPDTokenRecord }>("/api/v1/opd-tokens", payload);
    return response.data.data;
  },

  updateOPDTokenStatus: async (idOrToken: string | number, status: string): Promise<OPDTokenRecord> => {
    const response = await api.patch<{ data: OPDTokenRecord }>(`/api/v1/opd-tokens/${idOrToken}/status`, { status });
    return response.data.data;
  },

  getVitals: async (params?: { user_id?: number | string; patient_id?: number | string }): Promise<PatientVitalRecord[]> => {
    const response = await api.get<{ data: PatientVitalRecord[] }>("/api/v1/vitals", { params });
    return response.data?.data || [];
  },

  createVital: async (payload: CreateVitalPayload): Promise<PatientVitalRecord> => {
    const response = await api.post<{ data: PatientVitalRecord }>("/api/v1/vitals", payload);
    return response.data.data;
  },

  getCases: async (params?: { user_id?: number | string; patient_id?: number | string }): Promise<PatientCaseRecord[]> => {
    const response = await api.get<{ data: PatientCaseRecord[] }>("/api/v1/cases", { params });
    return response.data?.data || [];
  },

  createCase: async (payload: CreateCasePayload): Promise<PatientCaseRecord> => {
    const response = await api.post<{ data: PatientCaseRecord }>("/api/v1/cases", payload);
    return response.data.data;
  },

  updateCaseStatus: async (id: number | string, status: string): Promise<PatientCaseRecord> => {
    const response = await api.patch<{ data: PatientCaseRecord }>(`/api/v1/cases/${id}/status`, { status });
    return response.data.data;
  },

  getInvoices: async (params?: { patient_username?: string; patient_name?: string }): Promise<InvoiceRecord[]> => {
    const response = await api.get<{ data: InvoiceRecord[] }>("/api/v1/invoices", { params });
    return response.data?.data || [];
  },

  createInvoice: async (payload: CreateInvoicePayload): Promise<InvoiceRecord> => {
    const response = await api.post<{ data: InvoiceRecord }>("/api/v1/invoices", payload);
    return response.data.data;
  },

  markInvoicePaid: async (idOrNo: string | number, paymentMethod = "UPI"): Promise<InvoiceRecord> => {
    const response = await api.patch<{ data: InvoiceRecord }>(`/api/v1/invoices/${idOrNo}/pay`, {
      payment_method: paymentMethod,
    });
    return response.data.data;
  },
};
