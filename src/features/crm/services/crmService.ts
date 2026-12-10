import httpClient from "@/core/api/httpClient";
import { triggerPdfDownload, triggerPdfPrint } from "@/core/api/pdfClient";
import type {
  AppointmentRecord,
  BedRequestRecord,
  BedWardRecord,
  CreateAppointmentPayload,
  CreateBedRequestPayload,
  CreateCasePayload,
  CreateInvoicePayload,
  CreateOPDTokenPayload,
  CreatePrescriptionPayload,
  CreateVitalPayload,
  FeedbackRecord,
  InvoiceRecord,
  InvoiceSummaryResponse,
  MedicineRecord,
  MedicineSearchResult,
  OPDTokenRecord,
  PatientCaseRecord,
  PatientVitalRecord,
  PrescriptionRecord,
} from "@/features/crm/types/crm";

export type * from "@/features/crm/types/crm";

export const crmService = {
  getAppointments: async (params?: {
    patient_username?: string;
    doctor_name?: string;
  }): Promise<AppointmentRecord[]> => {
    const response = await httpClient.get<{ data: AppointmentRecord[] }>("/api/v1/appointments", {
      params,
    });
    return response.data?.data || [];
  },

  createAppointment: async (payload: CreateAppointmentPayload): Promise<AppointmentRecord> => {
    const response = await httpClient.post<{ data: AppointmentRecord }>("/api/v1/appointments", payload);
    return response.data.data;
  },

  updateAppointmentStatus: async (
    idOrRef: string | number,
    status: string
  ): Promise<AppointmentRecord> => {
    const response = await httpClient.patch<{ data: AppointmentRecord }>(
      `/api/v1/appointments/${idOrRef}/status`,
      { status }
    );
    return response.data.data;
  },

  updateAppointmentDetails: async (
    idOrRef: string | number,
    payload: {
      doctor_name?: string;
      speciality?: string;
      date?: string;
      time_slot?: string;
      status?: string;
    }
  ): Promise<AppointmentRecord> => {
    const response = await httpClient.patch<{ data: AppointmentRecord }>(
      `/api/v1/appointments/${idOrRef}`,
      payload
    );
    return response.data.data;
  },

  getPrescriptions: async (params?: {
    patient_username?: string;
    patient_name?: string;
    doctor_username?: string;
  }): Promise<PrescriptionRecord[]> => {
    const response = await httpClient.get<{ data: PrescriptionRecord[] }>("/api/v1/prescriptions", {
      params,
    });
    return response.data?.data || [];
  },

  createPrescription: async (payload: CreatePrescriptionPayload): Promise<PrescriptionRecord> => {
    const response = await httpClient.post<{ data: PrescriptionRecord }>(
      "/api/v1/prescriptions",
      payload
    );
    return response.data.data;
  },

  getOPDTokens: async (): Promise<OPDTokenRecord[]> => {
    const response = await httpClient.get<{ data: OPDTokenRecord[] }>("/api/v1/opd-tokens");
    return response.data?.data || [];
  },

  createOPDToken: async (payload: CreateOPDTokenPayload): Promise<OPDTokenRecord> => {
    const response = await httpClient.post<{ data: OPDTokenRecord }>("/api/v1/opd-tokens", payload);
    return response.data.data;
  },

  updateOPDTokenStatus: async (
    idOrToken: string | number,
    status: string
  ): Promise<OPDTokenRecord> => {
    const response = await httpClient.patch<{ data: OPDTokenRecord }>(
      `/api/v1/opd-tokens/${idOrToken}/status`,
      { status }
    );
    return response.data.data;
  },

  getVitals: async (params?: {
    user_id?: number | string;
    patient_id?: number | string;
  }): Promise<PatientVitalRecord[]> => {
    const response = await httpClient.get<{ data: PatientVitalRecord[] }>("/api/v1/vitals", {
      params,
    });
    return response.data?.data || [];
  },

  createVital: async (payload: CreateVitalPayload): Promise<PatientVitalRecord> => {
    const response = await httpClient.post<{ data: PatientVitalRecord }>("/api/v1/vitals", payload);
    return response.data.data;
  },

  getCases: async (params?: {
    user_id?: number | string;
    patient_id?: number | string;
  }): Promise<PatientCaseRecord[]> => {
    const response = await httpClient.get<{ data: PatientCaseRecord[] }>("/api/v1/cases", {
      params,
    });
    return response.data?.data || [];
  },

  createCase: async (payload: CreateCasePayload): Promise<PatientCaseRecord> => {
    const response = await httpClient.post<{ data: PatientCaseRecord }>("/api/v1/cases", payload);
    return response.data.data;
  },

  updateCaseStatus: async (id: number | string, status: string): Promise<PatientCaseRecord> => {
    const response = await httpClient.patch<{ data: PatientCaseRecord }>(
      `/api/v1/cases/${id}/status`,
      { status }
    );
    return response.data.data;
  },

  getInvoices: async (params?: {
    patient_username?: string;
    patient_name?: string;
    month?: string;
  }): Promise<InvoiceRecord[]> => {
    const response = await httpClient.get<{ data: InvoiceRecord[] }>("/api/v1/invoices", {
      params,
    });
    return response.data?.data || [];
  },

  getInvoiceSummary: async (month?: string): Promise<InvoiceSummaryResponse> => {
    const response = await httpClient.get<{ data: InvoiceSummaryResponse }>(
      "/api/v1/invoices/summary",
      { params: month ? { month } : undefined }
    );
    return response.data.data;
  },

  createInvoice: async (payload: CreateInvoicePayload): Promise<InvoiceRecord> => {
    const response = await httpClient.post<{ data: InvoiceRecord }>("/api/v1/invoices", payload);
    return response.data.data;
  },

  markInvoicePaid: async (idOrNo: string | number, paymentMethod = "Cash"): Promise<InvoiceRecord> => {
    const response = await httpClient.patch<{ data: InvoiceRecord }>(
      `/api/v1/invoices/${idOrNo}/pay`,
      { payment_method: paymentMethod }
    );
    return response.data.data;
  },

  updateInvoicePaymentMethod: async (
    idOrNo: string | number,
    paymentMethod: string
  ): Promise<InvoiceRecord> => {
    const response = await httpClient.patch<{ data: InvoiceRecord }>(
      `/api/v1/invoices/${idOrNo}/payment-method`,
      { payment_method: paymentMethod }
    );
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
    const response = await httpClient.get<{ data: BedWardRecord[] }>("/api/v1/beds");
    return response.data?.data || [];
  },

  createBed: async (payload: {
    ward_name: string;
    bed_number: string;
    department: string;
    status?: string;
  }): Promise<BedWardRecord> => {
    const response = await httpClient.post<{ data: BedWardRecord }>("/api/v1/beds", payload);
    return response.data.data;
  },

  updateBed: async (
    idOrNumber: string | number,
    payload: { status?: string; patient_name?: string }
  ): Promise<BedWardRecord> => {
    const response = await httpClient.patch<{ data: BedWardRecord }>(
      `/api/v1/beds/${idOrNumber}`,
      payload
    );
    return response.data.data;
  },

  getBedRequests: async (status?: string): Promise<BedRequestRecord[]> => {
    const response = await httpClient.get<{ data: BedRequestRecord[] }>("/api/v1/bed-requests", {
      params: status ? { status } : undefined,
    });
    return response.data?.data || [];
  },

  createBedRequest: async (payload: CreateBedRequestPayload): Promise<BedRequestRecord> => {
    const response = await httpClient.post<{ data: BedRequestRecord }>(
      "/api/v1/bed-requests",
      payload
    );
    return response.data.data;
  },

  approveBedRequest: async (
    idOrReqId: string | number,
    bedNumber: string
  ): Promise<{ request: BedRequestRecord; bed: BedWardRecord }> => {
    const response = await httpClient.patch<{
      data: { request: BedRequestRecord; bed: BedWardRecord };
    }>(`/api/v1/bed-requests/${encodeURIComponent(String(idOrReqId))}/approve`, {
      bed_number: bedNumber,
    });
    return response.data.data;
  },

  rejectBedRequest: async (idOrReqId: string | number): Promise<BedRequestRecord> => {
    const response = await httpClient.patch<{ data: BedRequestRecord }>(
      `/api/v1/bed-requests/${encodeURIComponent(String(idOrReqId))}/reject`
    );
    return response.data.data;
  },

  getMedicines: async (q?: string): Promise<MedicineRecord[]> => {
    const response = await httpClient.get<{ data: MedicineRecord[] }>("/api/v1/medicines", {
      params: q ? { q } : undefined,
    });
    return response.data?.data || [];
  },

  searchMedicines: async (query: string): Promise<MedicineSearchResult[]> => {
    const response = await httpClient.get<{ data: MedicineSearchResult[] }>(
      "/api/v1/medicines/search",
      { params: query.trim() ? { q: query.trim() } : undefined }
    );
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
    const response = await httpClient.post<{ data: MedicineRecord }>("/api/v1/medicines", payload);
    return response.data.data;
  },

  updateMedicine: async (
    id: number | string,
    payload: Partial<Omit<MedicineRecord, "ID">>
  ): Promise<MedicineRecord> => {
    const response = await httpClient.patch<{ data: MedicineRecord }>(
      `/api/v1/medicines/${id}`,
      payload
    );
    return response.data.data;
  },

  updateMedicineStock: async (id: number | string, stockQty: number): Promise<MedicineRecord> => {
    const response = await httpClient.patch<{ data: MedicineRecord }>(
      `/api/v1/medicines/${id}/stock`,
      { stock_qty: stockQty }
    );
    return response.data.data;
  },

  getFeedback: async (doctorName?: string): Promise<FeedbackRecord[]> => {
    const response = await httpClient.get<{ data: FeedbackRecord[] }>("/api/v1/feedback", {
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
    const response = await httpClient.post<{ data: FeedbackRecord }>("/api/v1/feedback", payload);
    return response.data.data;
  },
};
