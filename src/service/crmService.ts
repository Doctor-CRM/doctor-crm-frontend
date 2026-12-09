import axios from "axios";
import api, { getApiErrorMessage } from "./api";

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

export interface PrescriptionLineItem {
  medicine: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface PrescriptionRecord {
  ID?: number;
  rx_id: string;
  patient_username?: string;
  patient_name: string;
  patient_age?: number;
  patient_gender?: string;
  doctor_username?: string;
  doctor_name: string;
  doctor_speciality?: string;
  chief_complaints?: string;
  diagnosis?: string;
  lab_tests?: string;
  vitals_summary?: string;
  medicines: string;
  dosage: string;
  items_json?: string;
  notes?: string;
  follow_up_date?: string;
  prescribed_date: string;
}

export interface CreatePrescriptionPayload {
  patient_username?: string;
  patient_name: string;
  patient_age?: number;
  patient_gender?: string;
  doctor_username?: string;
  doctor_name?: string;
  doctor_speciality?: string;
  chief_complaints?: string;
  diagnosis?: string;
  lab_tests?: string;
  vitals_summary?: string;
  medicines?: string;
  dosage?: string;
  items?: PrescriptionLineItem[];
  notes?: string;
  follow_up_date?: string;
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

export interface InvoiceLineItem {
  name: string;
  qty: number;
  unit_price: number;
  amount?: number;
}

export interface InvoiceRecord {
  ID?: number;
  invoice_no: string;
  appointment_ref?: string;
  patient_username?: string;
  patient_name: string;
  patient_age?: number;
  patient_gender?: string;
  patient_phone?: string;
  doctor_name?: string;
  department?: string;
  description: string;
  consultation_fee: number;
  lab_charges: number;
  medicine_charges?: number;
  room_charges?: number;
  sub_total?: number;
  discount?: number;
  tax_percent?: number;
  tax_amount?: number;
  total_amount: number;
  items_json?: string;
  payment_status: "Pending" | "Paid";
  payment_method: string;
  billing_date: string;
}

export interface CreateInvoicePayload {
  appointment_ref?: string;
  patient_username?: string;
  patient_name: string;
  patient_age?: number;
  patient_gender?: string;
  patient_phone?: string;
  doctor_name?: string;
  department?: string;
  description?: string;
  consultation_fee: number;
  lab_charges?: number;
  medicine_charges?: number;
  room_charges?: number;
  discount?: number;
  tax_percent?: number;
  items?: InvoiceLineItem[];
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

export interface BedRequestRecord {
  ID?: number;
  CreatedAt?: string;
  request_id: string;
  patient_username?: string;
  patient_name: string;
  requested_by_doctor: string;
  preferred_ward?: string;
  priority: "Normal" | "Urgent" | "Critical";
  reason?: string;
  status: "Pending" | "Approved" | "Rejected";
  assigned_bed_number?: string;
  approved_by?: string;
}

export interface CreateBedRequestPayload {
  patient_username?: string;
  patient_name: string;
  requested_by_doctor?: string;
  preferred_ward?: string;
  priority?: "Normal" | "Urgent" | "Critical";
  reason?: string;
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

export interface MedicineSearchResult extends MedicineRecord {
  available: boolean;
  stock_status: "In Stock" | "Low Stock" | "Out of Stock";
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

const fetchPdfBlob = async (endpoint: string, postPayload?: unknown): Promise<Blob> => {
  try {
    const response = postPayload
      ? await api.post<Blob>(endpoint, postPayload, { responseType: "blob" })
      : await api.get<Blob>(endpoint, { responseType: "blob" });
    return new Blob([response.data], { type: "application/pdf" });
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.data instanceof Blob) {
      try {
        const text = await err.response.data.text();
        const parsed = JSON.parse(text) as { message?: string; error?: string };
        if (parsed.message || parsed.error) {
          throw new Error(parsed.message || parsed.error, { cause: err });
        }
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message && !(parseErr instanceof SyntaxError)) {
          throw parseErr;
        }
      }
    }
    throw new Error(getApiErrorMessage(err), { cause: err });
  }
};

const triggerPdfDownload = async (
  endpoint: string,
  filename: string,
  postPayload?: unknown
): Promise<void> => {
  const blob = await fetchPdfBlob(endpoint, postPayload);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

const triggerPdfPrint = async (endpoint: string, postPayload?: unknown): Promise<void> => {
  const blob = await fetchPdfBlob(endpoint, postPayload);
  const blobUrl = URL.createObjectURL(blob);
  const printWindow = window.open(blobUrl, "_blank", "noopener");
  if (printWindow) {
    printWindow.addEventListener("load", () => {
      try {
        printWindow.focus();
        printWindow.print();
      } catch {
        // Browser PDF viewer handles print shortcut if cross-frame blocked
      }
    });
  } else {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.src = blobUrl;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    };
    setTimeout(() => iframe.remove(), 60000);
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
};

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

  markInvoicePaid: async (idOrNo: string | number, paymentMethod = "Cash"): Promise<InvoiceRecord> => {
    const response = await api.patch<{ data: InvoiceRecord }>(`/api/v1/invoices/${idOrNo}/pay`, {
      payment_method: paymentMethod,
    });
    return response.data.data;
  },

  updateInvoicePaymentMethod: async (idOrNo: string | number, paymentMethod: string): Promise<InvoiceRecord> => {
    const response = await api.patch<{ data: InvoiceRecord }>(`/api/v1/invoices/${idOrNo}/payment-method`, {
      payment_method: paymentMethod,
    });
    return response.data.data;
  },

  downloadInvoicePDF: (idOrNo: string | number): Promise<void> =>
    triggerPdfDownload(
      `/api/v1/invoices/${encodeURIComponent(String(idOrNo))}/pdf`,
      `Invoice-${idOrNo}.pdf`
    ),

  printInvoicePDF: (idOrNo: string | number): Promise<void> =>
    triggerPdfPrint(`/api/v1/invoices/${encodeURIComponent(String(idOrNo))}/pdf?inline=1`),

  downloadInstantInvoiceSlipPDF: (payload: CreateInvoicePayload): Promise<void> =>
    triggerPdfDownload(
      "/api/v1/invoices/slip/pdf",
      `Fee-Slip-${new Date().toISOString().slice(0, 10)}.pdf`,
      payload
    ),

  printInstantInvoiceSlipPDF: (payload: CreateInvoicePayload): Promise<void> =>
    triggerPdfPrint("/api/v1/invoices/slip/pdf?inline=1", payload),

  downloadPrescriptionPDF: (idOrRxId: string | number): Promise<void> =>
    triggerPdfDownload(
      `/api/v1/prescriptions/${encodeURIComponent(String(idOrRxId))}/pdf`,
      `Prescription-${idOrRxId}.pdf`
    ),

  printPrescriptionPDF: (idOrRxId: string | number): Promise<void> =>
    triggerPdfPrint(`/api/v1/prescriptions/${encodeURIComponent(String(idOrRxId))}/pdf?inline=1`),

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

  getBedRequests: async (status?: string): Promise<BedRequestRecord[]> => {
    const response = await api.get<{ data: BedRequestRecord[] }>("/api/v1/bed-requests", {
      params: status ? { status } : undefined,
    });
    return response.data?.data || [];
  },

  createBedRequest: async (payload: CreateBedRequestPayload): Promise<BedRequestRecord> => {
    const response = await api.post<{ data: BedRequestRecord }>("/api/v1/bed-requests", payload);
    return response.data.data;
  },

  approveBedRequest: async (
    idOrReqId: string | number,
    bedNumber: string
  ): Promise<{ request: BedRequestRecord; bed: BedWardRecord }> => {
    const response = await api.patch<{ data: { request: BedRequestRecord; bed: BedWardRecord } }>(
      `/api/v1/bed-requests/${encodeURIComponent(String(idOrReqId))}/approve`,
      { bed_number: bedNumber }
    );
    return response.data.data;
  },

  rejectBedRequest: async (idOrReqId: string | number): Promise<BedRequestRecord> => {
    const response = await api.patch<{ data: BedRequestRecord }>(
      `/api/v1/bed-requests/${encodeURIComponent(String(idOrReqId))}/reject`
    );
    return response.data.data;
  },

  getMedicines: async (q?: string): Promise<MedicineRecord[]> => {
    const response = await api.get<{ data: MedicineRecord[] }>("/api/v1/medicines", {
      params: q ? { q } : undefined,
    });
    return response.data?.data || [];
  },

  searchMedicines: async (query: string): Promise<MedicineSearchResult[]> => {
    const response = await api.get<{ data: MedicineSearchResult[] }>("/api/v1/medicines/search", {
      params: query.trim() ? { q: query.trim() } : undefined,
    });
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

  updateMedicine: async (
    id: number | string,
    payload: Partial<Omit<MedicineRecord, "ID">>
  ): Promise<MedicineRecord> => {
    const response = await api.patch<{ data: MedicineRecord }>(`/api/v1/medicines/${id}`, payload);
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
