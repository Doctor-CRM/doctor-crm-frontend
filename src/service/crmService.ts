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
  status: "Pending Approval" | "Approved" | "Confirmed" | "Waiting" | "In Consultation" | "Completed" | "Cancelled";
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

export interface DoctorRevenueRow {
  doctor_name: string;
  invoice_count: number;
  paid_amount: number;
  pending_amount: number;
  total_amount: number;
}

export interface InvoiceSummaryResponse {
  month: string;
  total_paid: number;
  total_pending: number;
  total_revenue: number;
  by_doctor: DoctorRevenueRow[];
}

export interface BedWardRecord {
  ID?: number;
  ward_name: string;
  bed_number: string;
  department: string;
  status: "Available" | "Occupied" | "Maintenance";
  patient_name?: string;
}

export interface MedicineRecord {
  ID?: number;
  name: string;
  category: string;
  stock_qty: number;
  unit_price: number;
  expiry_date: string;
  supplier: string;
}

export interface FeedbackRecord {
  ID?: number;
  CreatedAt?: string;
  patient_username?: string;
  patient_name: string;
  doctor_name: string;
  appointment_ref?: string;
  rating: number;
  comment: string;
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

  updateAppointmentDetails: async (
    idOrRef: string | number,
    payload: { doctor_name?: string; speciality?: string; date?: string; time_slot?: string; status?: string }
  ): Promise<AppointmentRecord> => {
    const response = await api.patch<{ data: AppointmentRecord }>(`/api/v1/appointments/${idOrRef}`, payload);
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

  getInvoices: async (params?: { patient_username?: string; patient_name?: string; month?: string }): Promise<InvoiceRecord[]> => {
    const response = await api.get<{ data: InvoiceRecord[] }>("/api/v1/invoices", { params });
    return response.data?.data || [];
  },

  getInvoiceSummary: async (month?: string): Promise<InvoiceSummaryResponse> => {
    const response = await api.get<{ data: InvoiceSummaryResponse }>("/api/v1/invoices/summary", {
      params: month ? { month } : undefined,
    });
    return response.data.data;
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

  getBeds: async (): Promise<BedWardRecord[]> => {
    const response = await api.get<{ data: BedWardRecord[] }>("/api/v1/beds");
    return response.data?.data || [];
  },

  createBed: async (payload: { ward_name: string; bed_number: string; department: string; status?: string }): Promise<BedWardRecord> => {
    const response = await api.post<{ data: BedWardRecord }>("/api/v1/beds", payload);
    return response.data.data;
  },

  updateBed: async (idOrNumber: string | number, payload: { status?: string; patient_name?: string }): Promise<BedWardRecord> => {
    const response = await api.patch<{ data: BedWardRecord }>(`/api/v1/beds/${idOrNumber}`, payload);
    return response.data.data;
  },

  getMedicines: async (): Promise<MedicineRecord[]> => {
    const response = await api.get<{ data: MedicineRecord[] }>("/api/v1/medicines");
    return response.data?.data || [];
  },

  createMedicine: async (payload: {
    name: string;
    category: string;
    stock_qty: number;
    unit_price: number;
    expiry_date: string;
    supplier: string;
  }): Promise<MedicineRecord> => {
    const response = await api.post<{ data: MedicineRecord }>("/api/v1/medicines", payload);
    return response.data.data;
  },

  updateMedicineStock: async (id: number | string, stockQty: number): Promise<MedicineRecord> => {
    const response = await api.patch<{ data: MedicineRecord }>(`/api/v1/medicines/${id}/stock`, { stock_qty: stockQty });
    return response.data.data;
  },

  getFeedback: async (doctorName?: string): Promise<FeedbackRecord[]> => {
    const response = await api.get<{ data: FeedbackRecord[] }>("/api/v1/feedback", {
      params: doctorName ? { doctor_name: doctorName } : undefined,
    });
    return response.data?.data || [];
  },

  createFeedback: async (payload: {
    patient_username?: string;
    patient_name: string;
    doctor_name: string;
    appointment_ref?: string;
    rating: number;
    comment: string;
  }): Promise<FeedbackRecord> => {
    const response = await api.post<{ data: FeedbackRecord }>("/api/v1/feedback", payload);
    return response.data.data;
  },
};
