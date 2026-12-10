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
  status:
    | "Pending Approval"
    | "Approved"
    | "Confirmed"
    | "Waiting"
    | "In Consultation"
    | "Completed"
    | "Cancelled";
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
