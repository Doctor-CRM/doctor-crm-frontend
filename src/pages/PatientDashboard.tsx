import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { adminService } from "../service/adminService";
import { crmService, type InvoiceRecord, type PatientCaseRecord, type PatientVitalRecord } from "../service/crmService";
import { getApiErrorMessage } from "../service/api";
import { getEffectiveUsername } from "../utils/roleUtils";
import "./PatientDashboard.css";
import logoImg from "../assets/Hospital CRM Healthcare Logo (1).png";
import ThemeToggle from "../components/ThemeToggle";
import QrCodeBox from "../components/QrCodeBox";
import type { DoctorProfile, PatientProfile } from "../types/admin";

const HOSPITAL_UPI_ID = "hospitalcrm@icici";

interface PaidReceipt {
  invoiceNo: string;
  bookingRef: string;
  patientName: string;
  doctorName: string;
  fee: number;
  date: string;
  time: string;
  reason: string;
}

interface Appointment {
  id: string;
  doctorName: string;
  speciality: string;
  date: string;
  time: string;
  reason?: string;
  status: "Pending Approval" | "Approved" | "Confirmed" | "Waiting" | "In Consultation" | "Pending" | "Completed" | "Cancelled";
  location: string;
}

interface Prescription {
  id: string;
  doctorName: string;
  date: string;
  medicines: string;
  dosage: string;
}

export const PatientDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const effectiveUsername = getEffectiveUsername(user);
  const [activeTab, setActiveTab] = useState<"appointments" | "book" | "prescriptions" | "records" | "billing" | "card" | "doctors">("appointments");

  // Dynamic API Doctors List
  const [doctorsList, setDoctorsList] = useState<DoctorProfile[]>([]);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState<boolean>(false);
  const [doctorsError, setDoctorsError] = useState<string | null>(null);

  // Dynamic Patient Appointments, Prescriptions, Vitals, Cases, Profile & Invoices
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [vitalsList, setVitalsList] = useState<PatientVitalRecord[]>([]);
  const [casesList, setCasesList] = useState<PatientCaseRecord[]>([]);
  const [invoicesList, setInvoicesList] = useState<InvoiceRecord[]>([]);
  const [patientProfile, setPatientProfile] = useState<PatientProfile | null>(null);
  const [isRefreshingCard, setIsRefreshingCard] = useState<boolean>(false);
  const [editProfileOpen, setEditProfileOpen] = useState<boolean>(false);
  const [profName, setProfName] = useState("");
  const [profAge, setProfAge] = useState("");
  const [profGender, setProfGender] = useState("Male");
  const [profBlood, setProfBlood] = useState("O+");
  const [profContact, setProfContact] = useState("");
  const [profAddress, setProfAddress] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Doctor Search & Filter, Reschedule, and Feedback States
  const [doctorSearch, setDoctorSearch] = useState("");
  const [doctorSpecFilter, setDoctorSpecFilter] = useState("all");
  const [rescheduleApt, setRescheduleApt] = useState<Appointment | null>(null);
  const [reschedDate, setReschedDate] = useState("");
  const [reschedTime, setReschedTime] = useState("");
  const [feedbackApt, setFeedbackApt] = useState<Appointment | null>(null);
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState("");
  const [fbSuccessMsg, setFbSuccessMsg] = useState("");

  // OPD Fee Payment Modal State (UPI Online or Cash at Reception)
  const [paymentModalOpen, setPaymentModalOpen] = useState<boolean>(false);
  const [paymentStep, setPaymentStep] = useState<"qr" | "success" | "cashPending">("qr");
  const [paymentMode, setPaymentMode] = useState<"UPI" | "Cash">("UPI");
  const [payingAppointment, setPayingAppointment] = useState<Appointment | null>(null);
  const [payingInvoice, setPayingInvoice] = useState<InvoiceRecord | null>(null);
  const [paidReceipt, setPaidReceipt] = useState<PaidReceipt | null>(null);
  const [isBooking, setIsBooking] = useState<boolean>(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Booking Form State
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [reason, setReason] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState("");

  const todayDate = new Date().toISOString().split("T")[0];
  const selectedDoctorObj = doctorsList.find((doc) => doc.doctor_name === selectedDoctor);

  const fetchDoctors = useCallback(async () => {
    setIsLoadingDoctors(true);
    setDoctorsError(null);
    try {
      const data = await adminService.getDoctorData();
      setDoctorsList(data || []);
    } catch (err) {
      const msg = getApiErrorMessage(err);
      console.warn("Failed to fetch doctors list:", msg);
      setDoctorsError(msg);
    } finally {
      setIsLoadingDoctors(false);
    }
  }, []);

  const userId = user?.id;
  const userName = user?.name;

  const fetchPatientRecords = useCallback(async () => {
    try {
      const [apts, rxList, vitals, cases, invoices, profiles] = await Promise.all([
        crmService.getAppointments(effectiveUsername ? { patient_username: effectiveUsername } : undefined),
        crmService.getPrescriptions({
          patient_username: effectiveUsername || undefined,
          patient_name: userName || undefined,
        }),
        crmService.getVitals(userId ? { user_id: userId } : undefined),
        crmService.getCases(userId ? { user_id: userId } : undefined),
        crmService.getInvoices({
          patient_username: effectiveUsername || undefined,
          patient_name: userName || undefined,
        }),
        userId ? adminService.getPatientData(userId).catch(() => []) : Promise.resolve([]),
      ]);

      setAppointments(
        apts.map((a) => ({
          id: a.ref_id,
          doctorName: a.doctor_name,
          speciality: a.speciality || "Specialist",
          date: a.date,
          time: a.time_slot,
          reason: a.reason,
          status: (a.status as Appointment["status"]) || "Pending Approval",
          location: a.location || "Main OPD Wing",
        }))
      );

      setPrescriptions(
        rxList.map((rx) => ({
          id: rx.rx_id,
          doctorName: rx.doctor_name,
          date: rx.prescribed_date,
          medicines: rx.medicines,
          dosage: rx.dosage,
        }))
      );

      setVitalsList(vitals || []);
      setCasesList(cases || []);
      setInvoicesList(invoices || []);
      if (profiles && profiles.length > 0) {
        setPatientProfile(profiles[0]);
      }
    } catch (err) {
      console.warn("Failed to fetch patient appointments/prescriptions:", getApiErrorMessage(err));
    }
  }, [effectiveUsername, userName, userId]);

  const handleRefreshPatientCard = async () => {
    setIsRefreshingCard(true);
    await fetchPatientRecords();
    setIsRefreshingCard(false);
  };

  const openEditProfileModal = () => {
    setProfName(patientProfile?.patient_name || user?.name || effectiveUsername || "");
    setProfAge(patientProfile?.age ? String(patientProfile.age) : "");
    setProfGender(patientProfile?.gender && patientProfile.gender !== "N/A" ? patientProfile.gender : "Male");
    setProfBlood(patientProfile?.blood_group && patientProfile.blood_group !== "N/A" ? patientProfile.blood_group : "O+");
    setProfContact(patientProfile?.contact_number || "");
    setProfAddress(patientProfile?.address || "");
    setEditProfileOpen(true);
  };

  const handleSavePatientProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !profName.trim()) return;
    setIsSavingProfile(true);
    try {
      const res = await adminService.savePatientProfile({
        user_id: user.id,
        patient_name: profName.trim(),
        age: parseInt(profAge, 10) || 0,
        gender: profGender,
        blood_group: profBlood,
        contact_number: profContact.trim(),
        address: profAddress.trim(),
      });
      if (res?.data) {
        setPatientProfile(res.data);
      } else {
        await fetchPatientRecords();
      }
      setEditProfileOpen(false);
    } catch (err) {
      console.warn("Failed to save patient profile:", getApiErrorMessage(err));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleCancelAppointment = async (aptId: string) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === aptId ? { ...a, status: "Cancelled" } : a))
    );
    try {
      await crmService.updateAppointmentStatus(aptId, "Cancelled");
    } catch (err) {
      console.warn("Failed to cancel appointment:", getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchDoctors();
      void fetchPatientRecords();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchDoctors, fetchPatientRecords]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const patientDisplayName = patientProfile?.patient_name || user?.name || effectiveUsername || "Patient";

  const activePayDoctorName =
    payingAppointment?.doctorName || payingInvoice?.doctor_name || selectedDoctorObj?.doctor_name || "";
  const activePayDoctorObj = activePayDoctorName
    ? doctorsList.find((d) => d.doctor_name === activePayDoctorName)
    : selectedDoctorObj;
  const activePayFee =
    payingInvoice && payingInvoice.total_amount > 0
      ? payingInvoice.total_amount
      : activePayDoctorObj && activePayDoctorObj.consultation_fee > 0
      ? activePayDoctorObj.consultation_fee
      : 500;

  const pendingInvoices = invoicesList.filter((inv) => inv.payment_status === "Pending");

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor || !appointmentDate || !appointmentTime) return;
    const matchedDoctor = doctorsList.find((doc) => doc.doctor_name === selectedDoctor);
    setIsBooking(true);
    setBookingError(null);

    try {
      const savedApt = await crmService.createAppointment({
        patient_username: effectiveUsername || "patient",
        patient_name: patientDisplayName,
        doctor_name: selectedDoctor,
        speciality: matchedDoctor?.doctor_type || "Specialist",
        date: appointmentDate,
        time_slot: appointmentTime,
        reason: reason.trim(),
        location: "Main OPD Wing",
        type: "New Checkup",
      });

      const newApt: Appointment = {
        id: savedApt.ref_id,
        doctorName: savedApt.doctor_name,
        speciality: savedApt.speciality || matchedDoctor?.doctor_type || "Specialist",
        date: savedApt.date,
        time: savedApt.time_slot,
        reason: savedApt.reason,
        status: (savedApt.status as Appointment["status"]) || "Pending Approval",
        location: savedApt.location || "Main OPD Wing",
      };

      setAppointments((prev) => [newApt, ...prev]);
      setBookingSuccess("OPD request sent to Reception! Once approved, you can complete UPI payment in My Appointments.");
      setSelectedDoctor("");
      setAppointmentDate("");
      setAppointmentTime("");
      setReason("");

      setTimeout(() => {
        setBookingSuccess("");
        setActiveTab("appointments");
      }, 2200);
    } catch (err) {
      setBookingError(getApiErrorMessage(err));
    } finally {
      setIsBooking(false);
    }
  };

  const upsertInvoiceState = (savedInv: InvoiceRecord) => {
    setInvoicesList((prev) => {
      const exists = prev.some((inv) => inv.invoice_no === savedInv.invoice_no);
      return exists
        ? prev.map((inv) => (inv.invoice_no === savedInv.invoice_no ? savedInv : inv))
        : [savedInv, ...prev];
    });
  };

  const resolveTargetInvoice = (): InvoiceRecord | null =>
    payingInvoice ||
    (payingAppointment
      ? invoicesList.find((inv) => inv.appointment_ref && inv.appointment_ref === payingAppointment.id) || null
      : null);

  const openPaymentModal = (apt: Appointment | null, inv: InvoiceRecord | null) => {
    setPayingAppointment(apt);
    setPayingInvoice(inv);
    setBookingError(null);
    setPaymentMode(inv?.payment_method === "Cash" ? "Cash" : "UPI");
    setPaymentStep("qr");
    setPaidReceipt(null);
    setPaymentModalOpen(true);
  };

  const openPaymentForAppointment = (apt: Appointment, existingInv?: InvoiceRecord | null) => {
    const linkedInv =
      existingInv || invoicesList.find((inv) => inv.appointment_ref && inv.appointment_ref === apt.id) || null;
    openPaymentModal(apt, linkedInv);
  };

  const openPaymentForInvoice = (inv: InvoiceRecord) => {
    const linkedApt = inv.appointment_ref
      ? appointments.find((a) => a.id === inv.appointment_ref) || null
      : null;
    openPaymentModal(linkedApt, inv);
  };

  const handleConfirmUpiPayment = async () => {
    const targetInv = resolveTargetInvoice();
    if (!targetInv && !payingAppointment) return;

    setIsBooking(true);
    setBookingError(null);

    try {
      let savedInv: InvoiceRecord;
      const aptRef = payingAppointment?.id || targetInv?.appointment_ref || "";

      if (targetInv) {
        savedInv = await crmService.markInvoicePaid(targetInv.invoice_no, "UPI");
        upsertInvoiceState(savedInv);
        if (aptRef) {
          setAppointments((prev) =>
            prev.map((a) =>
              a.id === aptRef && (a.status === "Approved" || a.status === "Pending Approval")
                ? { ...a, status: "Confirmed" }
                : a
            )
          );
        }
      } else if (payingAppointment) {
        const [updatedApt, createdInv] = await Promise.all([
          crmService.updateAppointmentStatus(payingAppointment.id, "Confirmed"),
          crmService.createInvoice({
            appointment_ref: payingAppointment.id,
            patient_username: effectiveUsername || "patient",
            patient_name: patientDisplayName,
            doctor_name: payingAppointment.doctorName,
            description: payingAppointment.reason
              ? `OPD Consultation (${payingAppointment.date}) — ${payingAppointment.reason}`
              : `OPD Consultation (${payingAppointment.date})`,
            consultation_fee: activePayFee,
            lab_charges: 0,
            payment_method: "UPI",
            payment_status: "Paid",
          }),
        ]);
        savedInv = createdInv;
        setAppointments((prev) =>
          prev.map((a) =>
            a.id === payingAppointment.id
              ? { ...a, status: (updatedApt.status as Appointment["status"]) || "Confirmed" }
              : a
          )
        );
        upsertInvoiceState(savedInv);
      } else {
        return;
      }

      setPayingInvoice(savedInv);
      setPaidReceipt({
        invoiceNo: savedInv.invoice_no,
        bookingRef: aptRef || savedInv.invoice_no,
        patientName: patientDisplayName,
        doctorName: payingAppointment?.doctorName || savedInv.doctor_name || "OPD Consultation",
        fee: savedInv.total_amount || activePayFee,
        date: payingAppointment?.date || savedInv.billing_date,
        time: payingAppointment?.time || "Scheduled OPD",
        reason: payingAppointment?.reason || savedInv.description || "General OPD Consultation",
      });
      setPaymentStep("success");
    } catch (err) {
      setBookingError(getApiErrorMessage(err));
    } finally {
      setIsBooking(false);
    }
  };

  const handleSelectCashPayment = async () => {
    const targetInv = resolveTargetInvoice();
    if (!targetInv && !payingAppointment) return;

    setIsBooking(true);
    setBookingError(null);

    try {
      let updatedInv: InvoiceRecord;
      if (targetInv) {
        updatedInv = await crmService.updateInvoicePaymentMethod(targetInv.invoice_no, "Cash");
      } else if (payingAppointment) {
        updatedInv = await crmService.createInvoice({
          appointment_ref: payingAppointment.id,
          patient_username: effectiveUsername || "patient",
          patient_name: patientDisplayName,
          doctor_name: payingAppointment.doctorName,
          description: payingAppointment.reason
            ? `OPD Consultation (${payingAppointment.date}) — ${payingAppointment.reason}`
            : `OPD Consultation (${payingAppointment.date})`,
          consultation_fee: activePayFee,
          lab_charges: 0,
          payment_method: "Cash",
          payment_status: "Pending",
        });
      } else {
        return;
      }

      upsertInvoiceState(updatedInv);
      setPayingInvoice(updatedInv);
      setPaymentStep("cashPending");
    } catch (err) {
      setBookingError(getApiErrorMessage(err));
    } finally {
      setIsBooking(false);
    }
  };

  const handleDownloadBill = async (receipt: PaidReceipt) => {
    setPdfError(null);
    try {
      await crmService.downloadInvoicePDF(receipt.invoiceNo);
    } catch (err) {
      setBookingError(getApiErrorMessage(err));
    }
  };

  const handlePatientPdfAction = async (
    kind: "invoice" | "prescription",
    id: string,
    mode: "download" | "print"
  ) => {
    setPdfError(null);
    try {
      if (kind === "invoice") {
        await (mode === "download" ? crmService.downloadInvoicePDF(id) : crmService.printInvoicePDF(id));
      } else {
        await (mode === "download" ? crmService.downloadPrescriptionPDF(id) : crmService.printPrescriptionPDF(id));
      }
    } catch (err) {
      setPdfError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="dashboard-layout patient-theme">
      {/* Top Navbar */}
      <header className="dashboard-header">
        <div className="brand-section">
          <img src={logoImg} alt="Hospital CRM Logo" style={{ height: "38px", width: "auto", objectFit: "contain", borderRadius: "6px" }} />
          <div className="brand-badge patient-badge">🏥 Patient Portal</div>
          <h2>Hospital CRM</h2>
        </div>

        <div className="user-profile-section">
          <div className="emergency-call-badge">
            🚨 Helpline: <strong>1800-123-9999</strong>
          </div>

          <div className="logged-in-profile-badge">
            <div className="profile-badge-avatar patient">
              {effectiveUsername ? effectiveUsername.charAt(0).toUpperCase() : "P"}
            </div>
            <div className="profile-badge-text">
              <span className="profile-badge-label">Logged In</span>
              <span className="profile-badge-username">@{effectiveUsername || "patient"}</span>
            </div>
            <span className="profile-badge-role patient">Patient</span>
          </div>

          <ThemeToggle />

          <button onClick={handleLogout} className="dashboard-logout-btn">
            Logout
          </button>
        </div>
      </header>

      <div className="dashboard-body">
        {/* Navigation Sidebar */}
        <aside className="dashboard-sidebar">
          <nav className="sidebar-menu">
            <button
              className={`menu-item ${activeTab === "appointments" ? "active" : ""}`}
              onClick={() => setActiveTab("appointments")}
            >
              📅 My Appointments ({appointments.length})
            </button>
            <button
              className={`menu-item ${activeTab === "book" ? "active" : ""}`}
              onClick={() => setActiveTab("book")}
            >
              ➕ Book New Appointment
            </button>
            <button
              className={`menu-item ${activeTab === "prescriptions" ? "active" : ""}`}
              onClick={() => setActiveTab("prescriptions")}
            >
              💊 My Prescriptions ({prescriptions.length})
            </button>
            <button
              className={`menu-item ${activeTab === "records" ? "active" : ""}`}
              onClick={() => setActiveTab("records")}
            >
              🩺 Vitals &amp; Lab Cases ({vitalsList.length + casesList.length})
            </button>
            <button
              className={`menu-item ${activeTab === "billing" ? "active" : ""}`}
              onClick={() => setActiveTab("billing")}
            >
              💳 Bills &amp; Invoices ({invoicesList.length})
            </button>
            <button
              className={`menu-item ${activeTab === "card" ? "active" : ""}`}
              onClick={() => setActiveTab("card")}
            >
              🪪 Patient Health Card
            </button>
            <button
              className={`menu-item ${activeTab === "doctors" ? "active" : ""}`}
              onClick={() => setActiveTab("doctors")}
            >
              👨‍⚕️ Available Doctors ({doctorsList.length})
            </button>
          </nav>

          <div className="quick-stats-box">
            <h4>Health Summary</h4>
            <div className="stat-mini">
              <span>Active Bookings:</span>
              <strong>{appointments.filter((a) => a.status === "Confirmed").length}</strong>
            </div>
            <div className="stat-mini">
              <span>Prescriptions:</span>
              <strong>{prescriptions.length}</strong>
            </div>
          </div>

          <div className="sidebar-user-footer">
            <div className="sidebar-user-avatar patient">
              {effectiveUsername ? effectiveUsername.charAt(0).toUpperCase() : "P"}
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-label">Logged In Patient</span>
              <span className="sidebar-user-username">@{effectiveUsername || "patient"}</span>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main className="dashboard-main">
          {/* Patient Welcome Banner */}
          <div className="patient-hero-banner">
            <div className="patient-hero-text">
              <span className="patient-hero-eyebrow">Patient Care Hub</span>
              <h1>Welcome back, @{effectiveUsername || "patient"}</h1>
              <p>
                Schedule OPD consultations, track upcoming visits, and review
                your digital prescriptions in one place.
              </p>
            </div>
            <div className="patient-hero-actions">
              <button
                type="button"
                className="patient-primary-cta"
                onClick={() => setActiveTab("book")}
              >
                + Book OPD Visit
              </button>
              <button
                type="button"
                className="patient-secondary-cta"
                onClick={() => setActiveTab("doctors")}
              >
                Browse Doctors ({doctorsList.length})
              </button>
            </div>
          </div>

          {pdfError && (
            <div className="doctors-error-inline" role="alert" style={{ marginBottom: "16px", justifyContent: "space-between" }}>
              <span>⚠️ {pdfError}</span>
              <button type="button" className="retry-inline-btn" onClick={() => setPdfError(null)}>
                Dismiss
              </button>
            </div>
          )}

          {pendingInvoices.length > 0 && (
            <div
              role="status"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
                padding: "12px 16px",
                marginBottom: "16px",
                borderRadius: "10px",
                background: "rgba(245, 158, 11, 0.12)",
                border: "1px solid rgba(217, 119, 6, 0.35)",
              }}
            >
              <div style={{ fontSize: "13px", lineHeight: 1.5 }}>
                <strong>💳 Pending OPD Fee Request{pendingInvoices.length > 1 ? ` (${pendingInvoices.length})` : ""}:</strong>{" "}
                Invoice <strong>{pendingInvoices[0].invoice_no}</strong> ({pendingInvoices[0].doctor_name || "OPD"} — <strong>₹{pendingInvoices[0].total_amount}</strong>).{" "}
                {pendingInvoices[0].payment_method === "Cash"
                  ? "Cash selected — pay at Reception counter to unlock your Invoice PDF."
                  : "Choose UPI (instant) or Cash at Reception."}
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="action-btn start"
                  onClick={() => openPaymentForInvoice(pendingInvoices[0])}
                >
                  {pendingInvoices[0].payment_method === "Cash" ? "💵 View / Switch Mode" : "💳 Pay Now (UPI / Cash)"}
                </button>
                <button
                  type="button"
                  className="action-btn"
                  style={{ background: "var(--primary-light)", color: "var(--primary-dark)", border: "none" }}
                  onClick={() => setActiveTab("billing")}
                >
                  View Bills
                </button>
              </div>
            </div>
          )}

          {/* Top Metrics Cards */}
          <div className="stats-grid">
            <div className="stat-card blue">
              <div className="stat-icon">📅</div>
              <div className="stat-content">
                <h3>{appointments.length}</h3>
                <p>Total Booked Appointments</p>
              </div>
            </div>

            <div className="stat-card green">
              <div className="stat-icon">💊</div>
              <div className="stat-content">
                <h3>{prescriptions.length}</h3>
                <p>Digital Prescriptions</p>
              </div>
            </div>

            <div className="stat-card orange">
              <div className="stat-icon">👨‍⚕️</div>
              <div className="stat-content">
                <h3>{doctorsList.length}</h3>
                <p>Hospital Doctors Available</p>
              </div>
            </div>
          </div>

          {/* Tab 1: My Appointments */}
          {activeTab === "appointments" && (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>My Appointments Schedule</h3>
                  <div className="tab-account-badge">
                    🏥 Patient Account: <strong>@{effectiveUsername || "patient"}</strong>
                  </div>
                </div>
                <button
                  className="submit-presc-btn"
                  onClick={() => setActiveTab("book")}
                  style={{ padding: "8px 16px", fontSize: "13px" }}
                >
                  + Book Appointment
                </button>
              </div>

              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Booking Ref</th>
                      <th>Doctor Name</th>
                      <th>Speciality</th>
                      <th>Date</th>
                      <th>Time Slot</th>
                      <th>Clinic Location</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="empty-state">
                          No upcoming appointments booked yet.
                        </td>
                      </tr>
                    ) : (
                      appointments.map((apt) => (
                        <tr key={apt.id}>
                          <td><strong>{apt.id}</strong></td>
                          <td>{apt.doctorName}</td>
                          <td>
                            <span className="pill-tag role-doctor">
                              {apt.speciality}
                            </span>
                          </td>
                          <td>{apt.date}</td>
                          <td>{apt.time}</td>
                          <td>{apt.location}</td>
                          <td>
                            <span className={`status-tag ${apt.status.toLowerCase().replace(/\s+/g, "-")}`}>
                              {apt.status}
                            </span>
                          </td>
                          <td>
                            {(() => {
                              const linkedInv = invoicesList.find(
                                (inv) => inv.appointment_ref && inv.appointment_ref === apt.id
                              );
                              return (
                                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                                  {linkedInv?.payment_status === "Paid" ? (
                                    <>
                                      <button
                                        type="button"
                                        className="action-btn complete"
                                        onClick={() => handlePatientPdfAction("invoice", linkedInv.invoice_no, "download")}
                                      >
                                        ⬇ Invoice PDF
                                      </button>
                                      <button
                                        type="button"
                                        className="action-btn"
                                        style={{ background: "var(--primary-light)", color: "var(--primary-dark)", border: "none" }}
                                        onClick={() => handlePatientPdfAction("invoice", linkedInv.invoice_no, "print")}
                                      >
                                        🖨️ Print A4
                                      </button>
                                    </>
                                  ) : (apt.status === "Approved" || linkedInv?.payment_status === "Pending") ? (
                                    <button
                                      type="button"
                                      className="action-btn start"
                                      onClick={() => openPaymentForAppointment(apt, linkedInv)}
                                    >
                                      {linkedInv?.payment_method === "Cash"
                                        ? "💵 Cash Pending (Pay / Switch)"
                                        : "💳 Pay Fee (UPI / Cash)"}
                                    </button>
                                  ) : null}
                                  {(apt.status === "Confirmed" || apt.status === "Completed") && (
                                    <button
                                      type="button"
                                      className="action-btn complete"
                                      onClick={() => {
                                        setFeedbackApt(apt);
                                        setFbRating(5);
                                        setFbComment("");
                                      }}
                                    >
                                      ⭐ Rate
                                    </button>
                                  )}
                                  {apt.status !== "Completed" && apt.status !== "Cancelled" ? (
                                    <>
                                      <button
                                        type="button"
                                        className="action-btn"
                                        style={{ background: "var(--primary-light)", color: "var(--primary-dark)", border: "none" }}
                                        onClick={() => {
                                          setRescheduleApt(apt);
                                          setReschedDate(apt.date);
                                          setReschedTime(apt.time);
                                        }}
                                      >
                                        🗓️ Reschedule
                                      </button>
                                      <button
                                        type="button"
                                        className="action-btn"
                                        style={{ background: "var(--danger-bg)", color: "var(--danger-text)", border: "1px solid var(--danger-border)" }}
                                        onClick={() => handleCancelAppointment(apt.id)}
                                      >
                                        Cancel
                                      </button>
                                    </>
                                  ) : (
                                    <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>—</span>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Tab 2: Book New Appointment */}
          {activeTab === "book" && (
            <section className="dashboard-section patient-book-section">
              <div className="section-header booking-section-header">
                <div>
                  <h3>Book OPD Appointment Slot</h3>
                  <div className="tab-account-badge">
                    📅 Booking For Account: <strong>@{effectiveUsername || "patient"}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  className="patient-link-btn"
                  onClick={() => setActiveTab("doctors")}
                >
                  View Full Doctors Directory →
                </button>
              </div>

              {bookingSuccess && (
                <div className="alert-banner success-alert" role="status" aria-live="polite">
                  ✅ {bookingSuccess}
                </div>
              )}

              {bookingError && (
                <div className="doctors-error-inline" style={{ marginBottom: "16px" }} role="alert">
                  <span>Failed to book appointment: {bookingError}</span>
                </div>
              )}

              <div className="booking-layout">
                <form onSubmit={handleBookAppointment} className="prescription-form booking-form-card">
                  <div className="form-group">
                    <label htmlFor="patient-doctor-select">
                      Select Specialist Doctor <span className="required-star" aria-hidden="true">*</span>
                    </label>
                    <select
                      id="patient-doctor-select"
                      name="doctor"
                      value={selectedDoctor}
                      onChange={(e) => setSelectedDoctor(e.target.value)}
                      disabled={isLoadingDoctors}
                      required
                    >
                      <option value="" disabled>
                        {isLoadingDoctors
                          ? "Loading doctors from database..."
                          : doctorsList.length === 0
                          ? "No doctors found in database"
                          : "Choose a specialist doctor"}
                      </option>
                      {doctorsList.map((doc) => (
                        <option key={doc.id} value={doc.doctor_name}>
                          {doc.doctor_name} ({doc.doctor_type}
                          {doc.consultation_fee > 0 ? ` - ₹${doc.consultation_fee}` : ""})
                        </option>
                      ))}
                    </select>
                    {doctorsError && (
                      <div className="doctors-error-inline" role="alert">
                        <span>Failed to load doctors: {doctorsError}</span>
                        <button
                          type="button"
                          onClick={fetchDoctors}
                          className="retry-inline-btn"
                        >
                          Retry
                        </button>
                      </div>
                    )}
                  </div>

                  {selectedDoctorObj && (
                    <div className="selected-doctor-preview">
                      <div className="selected-doc-avatar" aria-hidden="true">
                        {selectedDoctorObj.doctor_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="selected-doc-meta">
                        <div className="selected-doc-top">
                          <strong>{selectedDoctorObj.doctor_name}</strong>
                          <span className="pill-tag role-doctor">{selectedDoctorObj.doctor_type}</span>
                        </div>
                        <div className="selected-doc-sub">
                          <span>{selectedDoctorObj.experience_years} yrs exp</span>
                          <span>•</span>
                          <span>
                            {selectedDoctorObj.consultation_fee > 0
                              ? `₹${selectedDoctorObj.consultation_fee} fee`
                              : "Standard OPD fee"}
                          </span>
                          <span>•</span>
                          <span className={selectedDoctorObj.availability_status === "available" ? "doc-avail-ok" : "doc-avail-off"}>
                            {selectedDoctorObj.availability_status}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="patient-apt-date">
                        Preferred Date <span className="required-star" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="patient-apt-date"
                        name="appointmentDate"
                        type="date"
                        min={todayDate}
                        value={appointmentDate}
                        onChange={(e) => setAppointmentDate(e.target.value)}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="patient-apt-time">
                        Time Slot <span className="required-star" aria-hidden="true">*</span>
                      </label>
                      <select
                        id="patient-apt-time"
                        name="appointmentTime"
                        value={appointmentTime}
                        onChange={(e) => setAppointmentTime(e.target.value)}
                        required
                      >
                        <option value="" disabled>Select Time Slot</option>
                        <option value="09:30 AM">09:30 AM - Morning Slot</option>
                        <option value="11:00 AM">11:00 AM - Morning Slot</option>
                        <option value="02:30 PM">02:30 PM - Afternoon Slot</option>
                        <option value="04:30 PM">04:30 PM - Evening Slot</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="patient-apt-reason">Health Concern / Reason for Visit</label>
                    <textarea
                      id="patient-apt-reason"
                      name="reason"
                      rows={3}
                      placeholder="Briefly describe your symptoms, duration, or reason for consultation..."
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </div>

                  <div className="booking-form-actions">
                    <button type="submit" className="submit-presc-btn booking-submit-btn" disabled={isBooking}>
                      {isBooking ? "Submitting..." : "Send OPD Request to Reception"}
                    </button>
                  </div>
                </form>

                <aside className="booking-summary-panel" aria-label="Appointment summary">
                  <h4>Visit Summary</h4>
                  <p className="summary-subtitle">Review your OPD booking details before confirming.</p>

                  <div className="summary-list">
                    <div className="summary-row">
                      <span>Patient</span>
                      <strong>@{effectiveUsername || "patient"}</strong>
                    </div>
                    <div className="summary-row">
                      <span>Doctor</span>
                      <strong>{selectedDoctor || "Not selected"}</strong>
                    </div>
                    <div className="summary-row">
                      <span>Speciality</span>
                      <strong>{selectedDoctorObj?.doctor_type || "—"}</strong>
                    </div>
                    <div className="summary-row">
                      <span>Date</span>
                      <strong>{appointmentDate || "Not selected"}</strong>
                    </div>
                    <div className="summary-row">
                      <span>Time Slot</span>
                      <strong>{appointmentTime || "Not selected"}</strong>
                    </div>
                    <div className="summary-row">
                      <span>Location</span>
                      <strong>Main OPD Wing</strong>
                    </div>
                  </div>

                  <div className="summary-note">
                    <strong>Arrival Tip:</strong> Please arrive 10 minutes early with any prior reports. For urgent care, call <strong>1800-123-9999</strong>.
                  </div>
                </aside>
              </div>
            </section>
          )}

          {/* Tab 3: Prescriptions */}
          {activeTab === "prescriptions" && (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>My Digital Prescriptions</h3>
                  <div className="tab-account-badge">
                    💊 Prescriptions for: <strong>@{effectiveUsername || "patient"}</strong>
                  </div>
                </div>
              </div>

              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Rx ID</th>
                      <th>Doctor Name</th>
                      <th>Date</th>
                      <th>Prescribed Medicines</th>
                      <th>Dosage Instructions</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prescriptions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="empty-state">
                          No digital prescriptions available.
                        </td>
                      </tr>
                    ) : (
                      prescriptions.map((rx) => (
                        <tr key={rx.id}>
                          <td><strong>{rx.id}</strong></td>
                          <td>{rx.doctorName}</td>
                          <td>{rx.date}</td>
                          <td>{rx.medicines}</td>
                          <td>{rx.dosage}</td>
                          <td>
                            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                              <button
                                type="button"
                                className="action-btn start"
                                onClick={() => handlePatientPdfAction("prescription", rx.id, "download")}
                              >
                                ⬇ PDF
                              </button>
                              <button
                                type="button"
                                className="action-btn complete"
                                onClick={() => handlePatientPdfAction("prescription", rx.id, "print")}
                              >
                                🖨️ Print A4
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Tab: Vitals & Lab Cases */}
          {activeTab === "records" && (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>Health Vitals &amp; Lab Cases</h3>
                  <div className="tab-account-badge">
                    🩺 Clinical Records for: <strong>@{effectiveUsername || "patient"}</strong>
                  </div>
                </div>
              </div>

              <h4 style={{ margin: "12px 0 10px", fontSize: "15px", color: "var(--text-primary)" }}>
                Recorded Vitals
              </h4>
              <div className="table-responsive" style={{ marginBottom: "24px" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Blood Pressure</th>
                      <th>Heart Rate</th>
                      <th>Temperature</th>
                      <th>SpO2</th>
                      <th>Weight / Height</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vitalsList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="empty-state">
                          No vitals recorded yet.
                        </td>
                      </tr>
                    ) : (
                      vitalsList.map((v, idx) => (
                        <tr key={v.ID || idx}>
                          <td><strong>{v.blood_pressure}</strong></td>
                          <td>{v.heart_rate} bpm</td>
                          <td>{v.body_temperature} °F</td>
                          <td>{v.spo2}%</td>
                          <td>{v.weight_kg || "—"} kg / {v.height_cm || "—"} cm</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <h4 style={{ margin: "12px 0 10px", fontSize: "15px", color: "var(--text-primary)" }}>
                Clinical Cases &amp; Lab Tests
              </h4>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Doctor</th>
                      <th>Diagnosis / Problem</th>
                      <th>Lab Tests</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {casesList.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="empty-state">
                          No clinical cases or lab tests recorded yet.
                        </td>
                      </tr>
                    ) : (
                      casesList.map((c, idx) => (
                        <tr key={c.ID || idx}>
                          <td><strong>{c.doctor?.doctor_name || `Doctor #${c.doctor_id}`}</strong></td>
                          <td>{c.problem_details}</td>
                          <td>{c.test_details || "None ordered"}</td>
                          <td>
                            <span className="status-tag confirmed" style={{ textTransform: "capitalize" }}>
                              {c.patient_status.replace(/_/g, " ")}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Tab: Bills & Invoices */}
          {activeTab === "billing" && (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>Hospital Bills &amp; Invoices</h3>
                  <div className="tab-account-badge">
                    💳 Billing History for: <strong>@{effectiveUsername || "patient"}</strong>
                  </div>
                </div>
              </div>

              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Invoice #</th>
                      <th>Date</th>
                      <th>Doctor / Service</th>
                      <th>Total Amount</th>
                      <th>Method</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoicesList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="empty-state">
                          No invoices generated yet.
                        </td>
                      </tr>
                    ) : (
                      invoicesList.map((inv) => (
                        <tr key={inv.invoice_no}>
                          <td><strong>{inv.invoice_no}</strong></td>
                          <td>{inv.billing_date}</td>
                          <td>
                            <div><strong>{inv.doctor_name || "OPD Consultation"}</strong></div>
                            <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>{inv.description}</div>
                          </td>
                          <td><strong>₹{inv.total_amount}</strong></td>
                          <td>{inv.payment_method}</td>
                          <td>
                            <span className={`status-tag ${inv.payment_status === "Paid" ? "completed" : "pending"}`}>
                              {inv.payment_status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                              {inv.payment_status === "Pending" ? (
                                <>
                                  <button
                                    type="button"
                                    className="action-btn start"
                                    onClick={() => openPaymentForInvoice(inv)}
                                  >
                                    {inv.payment_method === "Cash"
                                      ? "💵 Cash Pending (Pay / Switch)"
                                      : "💳 Pay Now (UPI / Cash)"}
                                  </button>
                                  {inv.payment_method === "Cash" && (
                                    <span style={{ color: "#b45309", fontWeight: 600, fontSize: "12px" }}>
                                      Pay at Reception to unlock PDF
                                    </span>
                                  )}
                                </>
                              ) : (
                                <>
                                  <span style={{ color: "#15803d", fontWeight: 600, fontSize: "12px" }}>✓ Paid</span>
                                  <button
                                    type="button"
                                    className="action-btn complete"
                                    onClick={() => handlePatientPdfAction("invoice", inv.invoice_no, "download")}
                                  >
                                    ⬇ Invoice PDF
                                  </button>
                                  <button
                                    type="button"
                                    className="action-btn"
                                    style={{ background: "var(--primary-light)", color: "var(--primary-dark)", border: "none" }}
                                    onClick={() => handlePatientPdfAction("invoice", inv.invoice_no, "print")}
                                  >
                                    🖨️ Print A4
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Tab: Digital Patient Health Card */}
          {activeTab === "card" && (() => {
            const latestVital = vitalsList[0];
            const lastVisit = appointments[0];
            const latestRx = prescriptions[0];
            const latestCase = casesList[0];
            const genderNormalized = (patientProfile?.gender || "").toLowerCase();
            const isFemale = genderNormalized === "female" || genderNormalized === "f";
            const cardQrPayload = JSON.stringify({
              name: patientDisplayName,
              gender: patientProfile?.gender || "N/A",
              address: patientProfile?.address || "Not provided",
              vitals: latestVital
                ? `${latestVital.blood_pressure}, HR ${latestVital.heart_rate}bpm, SpO2 ${latestVital.spo2}%`
                : "No vitals",
              lastVisit: lastVisit ? `${lastVisit.doctorName} (${lastVisit.date})` : "None",
              medicines: latestRx ? latestRx.medicines : "None",
            });

            return (
              <section className="dashboard-section">
                <div className="section-header">
                  <div>
                    <h3>Digital Patient Health Card</h3>
                    <div className="tab-account-badge">
                      🪪 Smart Hospital ID: <strong>{patientProfile?.id ? `#PAT-${patientProfile.id}` : patientDisplayName}</strong>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="action-btn"
                      style={{ background: "var(--primary-light)", color: "var(--primary-dark)", border: "none" }}
                      onClick={openEditProfileModal}
                    >
                      ✏️ Edit Profile
                    </button>
                    <button
                      type="button"
                      className="action-btn start"
                      onClick={handleRefreshPatientCard}
                      disabled={isRefreshingCard}
                    >
                      {isRefreshingCard ? "Refreshing..." : "↻ Refresh Card"}
                    </button>
                    <button
                      type="button"
                      className="action-btn complete"
                      onClick={() => window.print()}
                    >
                      🖨️ Print Card
                    </button>
                  </div>
                </div>

                <div className="patient-id-card">
                  <div className="patient-id-card-top">
                    {/* Left: Gender Portrait */}
                    <div className="patient-gender-photo" aria-label={`Gender avatar: ${patientProfile?.gender || "Patient"}`}>
                      {isFemale ? (
                        <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                          <circle cx="32" cy="32" r="30" fill="#fce7f3" />
                          <circle cx="32" cy="24" r="10" fill="#be185d" />
                          <path d="M16 52c0-9 7-15 16-15s16 6 16 15" fill="#db2777" />
                        </svg>
                      ) : (
                        <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                          <circle cx="32" cy="32" r="30" fill="#dbeafe" />
                          <circle cx="32" cy="24" r="10" fill="#1d4ed8" />
                          <path d="M16 52c0-9 7-15 16-15s16 6 16 15" fill="#2563eb" />
                        </svg>
                      )}
                      <span className="gender-pill">
                        {patientProfile?.gender && patientProfile.gender !== "N/A"
                          ? patientProfile.gender
                          : "Patient"}
                      </span>
                    </div>

                    {/* Center: Name, Address & Metadata */}
                    <div className="patient-id-details">
                      <div className="patient-id-name-row">
                        <h4>{patientDisplayName}</h4>
                      </div>
                      <p className="patient-id-address">
                        <strong>Address:</strong> {patientProfile?.address || "Address not updated yet"}
                      </p>
                      <div className="patient-id-meta">
                        <span><strong>Age:</strong> {patientProfile?.age ? `${patientProfile.age} yrs` : "—"}</span>
                        <span><strong>Blood:</strong> {patientProfile?.blood_group && patientProfile.blood_group !== "N/A" ? patientProfile.blood_group : "—"}</span>
                        <span><strong>Contact:</strong> {patientProfile?.contact_number || "—"}</span>
                      </div>
                    </div>

                    {/* Right: Small QR with full clinical summary */}
                    <div className="patient-id-qr">
                      <QrCodeBox value={cardQrPayload} size={96} alt="Patient Health Card QR" />
                      <span>Scan for summary</span>
                    </div>
                  </div>

                  {/* Clinical Details Grid */}
                  <div className="patient-id-clinical-grid">
                    <div className="clinical-mini-box">
                      <span className="mini-label">Latest Vitals</span>
                      <strong>
                        {latestVital
                          ? `BP ${latestVital.blood_pressure} • HR ${latestVital.heart_rate} bpm`
                          : "No vitals recorded"}
                      </strong>
                      <small>
                        {latestVital
                          ? `Temp ${latestVital.body_temperature}°F • SpO2 ${latestVital.spo2}%`
                          : "Click Refresh after checkup"}
                      </small>
                    </div>

                    <div className="clinical-mini-box">
                      <span className="mini-label">Last Visit</span>
                      <strong>{lastVisit ? lastVisit.doctorName : "No visits yet"}</strong>
                      <small>
                        {lastVisit ? `${lastVisit.date} (${lastVisit.speciality})` : "Book an OPD slot"}
                      </small>
                    </div>

                    <div className="clinical-mini-box">
                      <span className="mini-label">Recent Medicines</span>
                      <strong>{latestRx ? latestRx.medicines : "No active Rx"}</strong>
                      <small>{latestRx ? latestRx.dosage : "Issued prescriptions appear here"}</small>
                    </div>

                    <div className="clinical-mini-box">
                      <span className="mini-label">Diagnosis / Case</span>
                      <strong>{latestCase ? latestCase.problem_details : "No active cases"}</strong>
                      <small>
                        {latestCase
                          ? `Status: ${latestCase.patient_status.replace(/_/g, " ")}`
                          : "Lab & case notes appear here"}
                      </small>
                    </div>
                  </div>
                </div>
              </section>
            );
          })()}

          {/* Tab 4: Available Hospital Doctors */}
          {activeTab === "doctors" && (() => {
            const filteredDoctors = doctorsList.filter((doc) => {
              const matchesSearch =
                !doctorSearch.trim() ||
                doc.doctor_name.toLowerCase().includes(doctorSearch.toLowerCase()) ||
                doc.doctor_type.toLowerCase().includes(doctorSearch.toLowerCase());
              const matchesSpec =
                doctorSpecFilter === "all" || doc.doctor_type === doctorSpecFilter;
              return matchesSearch && matchesSpec;
            });
            const uniqueSpecs = Array.from(new Set(doctorsList.map((d) => d.doctor_type).filter(Boolean)));
            return (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>Hospital Doctors Directory</h3>
                  <div className="tab-account-badge">
                    👨‍⚕️ Consulting Directory as: <strong>@{effectiveUsername || "patient"}</strong>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <input
                    type="search"
                    className="table-search-input"
                    placeholder="Search doctor or speciality..."
                    value={doctorSearch}
                    onChange={(e) => setDoctorSearch(e.target.value)}
                  />
                  <select
                    className="table-search-input"
                    value={doctorSpecFilter}
                    onChange={(e) => setDoctorSpecFilter(e.target.value)}
                  >
                    <option value="all">All Specialities</option>
                    {uniqueSpecs.map((spec) => (
                      <option key={spec} value={spec}>{spec}</option>
                    ))}
                  </select>
                </div>
              </div>

              {isLoadingDoctors ? (
                <div className="empty-state">Loading Doctors Directory from Database...</div>
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Doc ID</th>
                        <th>Doctor Name</th>
                        <th>Speciality</th>
                        <th>Experience</th>
                        <th>Consultation Fee</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDoctors.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="empty-state">
                            No matching doctors found.
                          </td>
                        </tr>
                      ) : (
                        filteredDoctors.map((doc) => (
                          <tr key={doc.id}>
                            <td><strong>#DOC-{doc.id}</strong></td>
                            <td><strong>{doc.doctor_name}</strong></td>
                            <td>
                              <span className="pill-tag role-doctor">
                                {doc.doctor_type}
                              </span>
                            </td>
                            <td>{doc.experience_years} Years</td>
                            <td><strong>₹{doc.consultation_fee}</strong></td>
                            <td>
                              <span
                                className={`badge-availability ${
                                  doc.availability_status === "available"
                                    ? "available"
                                    : "unavailable"
                                }`}
                              >
                                {doc.availability_status.toUpperCase()}
                              </span>
                            </td>
                            <td>
                              <button
                                className="action-btn start"
                                onClick={() => {
                                  setSelectedDoctor(doc.doctor_name);
                                  setActiveTab("book");
                                }}
                              >
                                Book Now
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            );
          })()}
        </main>
      </div>

      {/* OPD Payment Modal (UPI Online or Cash at Reception) */}
      {paymentModalOpen && (
        <div className="upi-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="upi-modal-title">
          <div className="upi-modal-card">
            <div className="upi-modal-header">
              <h3 id="upi-modal-title">
                {paymentStep === "qr"
                  ? "OPD Fee Payment"
                  : paymentStep === "cashPending"
                  ? "Cash Payment Selected"
                  : "Payment Successful"}
              </h3>
              <button
                type="button"
                className="upi-modal-close"
                onClick={() => {
                  setPaymentModalOpen(false);
                  if (paymentStep === "success") {
                    setActiveTab("appointments");
                  }
                }}
                aria-label="Close payment modal"
              >
                ✕
              </button>
            </div>

            {paymentStep === "qr" && (payingAppointment || payingInvoice) ? (
              <div className="upi-modal-body">
                <div className="upi-summary-box">
                  {payingInvoice && (
                    <div><span>Invoice No.</span><strong>{payingInvoice.invoice_no}</strong></div>
                  )}
                  <div><span>Patient Name</span><strong>{patientDisplayName}</strong></div>
                  <div>
                    <span>Concern / Description</span>
                    <strong>{payingAppointment?.reason || payingInvoice?.description || "General OPD Consultation"}</strong>
                  </div>
                  <div>
                    <span>Doctor Name</span>
                    <strong>{payingAppointment?.doctorName || payingInvoice?.doctor_name || "OPD Consultation"}</strong>
                  </div>
                  <div><span>Consultation Fee</span><strong className="upi-fee-highlight">₹{activePayFee}</strong></div>
                </div>

                {/* Payment Mode Selector */}
                <div
                  role="tablist"
                  aria-label="Payment method"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "8px",
                    marginBottom: "14px",
                  }}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={paymentMode === "UPI"}
                    onClick={() => {
                      setPaymentMode("UPI");
                      setBookingError(null);
                    }}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: paymentMode === "UPI" ? "2px solid var(--primary-color, #2563eb)" : "1px solid var(--border-color, #cbd5e1)",
                      background: paymentMode === "UPI" ? "var(--primary-light, #eff6ff)" : "transparent",
                      color: paymentMode === "UPI" ? "var(--primary-dark, #1d4ed8)" : "inherit",
                      fontWeight: 600,
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    📱 Pay Online (UPI)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={paymentMode === "Cash"}
                    onClick={() => {
                      setPaymentMode("Cash");
                      setBookingError(null);
                    }}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: paymentMode === "Cash" ? "2px solid #d97706" : "1px solid var(--border-color, #cbd5e1)",
                      background: paymentMode === "Cash" ? "rgba(245, 158, 11, 0.14)" : "transparent",
                      color: paymentMode === "Cash" ? "#b45309" : "inherit",
                      fontWeight: 600,
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    💵 Cash at Reception
                  </button>
                </div>

                {paymentMode === "UPI" ? (
                  <div className="upi-qr-section">
                    <QrCodeBox
                      value={`upi://pay?pa=${HOSPITAL_UPI_ID}&pn=Hospital%20CRM&am=${activePayFee}&cu=INR&tn=${encodeURIComponent(`OPD ${payingAppointment?.doctorName || payingInvoice?.doctor_name || "Fee"}`)}`}
                      size={176}
                      alt="Hospital UPI Payment QR"
                    />
                    <div className="upi-id-pill">
                      <span>Hospital UPI ID:</span> <strong>{HOSPITAL_UPI_ID}</strong>
                    </div>
                    <p className="upi-doc-note">
                      Instant confirmation & Invoice PDF for <strong>{payingAppointment?.doctorName || payingInvoice?.doctor_name || "OPD"}</strong>
                    </p>
                  </div>
                ) : (
                  <div
                    style={{
                      padding: "14px 16px",
                      borderRadius: "10px",
                      background: "rgba(245, 158, 11, 0.1)",
                      border: "1px solid rgba(217, 119, 6, 0.35)",
                      marginBottom: "14px",
                      fontSize: "13px",
                      lineHeight: 1.6,
                    }}
                  >
                    <p style={{ margin: "0 0 6px 0", fontWeight: 700, color: "#b45309" }}>
                      💵 Pay ₹{activePayFee} Cash at Hospital Reception Counter
                    </p>
                    <p style={{ margin: 0, color: "var(--text-muted)" }}>
                      After confirming Cash mode, pay at the Reception desk. Once the receptionist marks your bill as{" "}
                      <strong>Paid</strong>, your appointment is confirmed and your <strong>A4 Invoice PDF</strong> will unlock on both portals.
                    </p>
                  </div>
                )}

                {bookingError && (
                  <div className="doctors-error-inline" role="alert" style={{ marginBottom: "12px" }}>
                    <span>{bookingError}</span>
                  </div>
                )}

                <div className="upi-modal-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setPaymentModalOpen(false)}
                    disabled={isBooking}
                    style={{ marginTop: 0 }}
                  >
                    Cancel
                  </button>
                  {paymentMode === "UPI" ? (
                    <button
                      type="button"
                      className="submit-presc-btn"
                      onClick={handleConfirmUpiPayment}
                      disabled={isBooking}
                    >
                      {isBooking ? "Confirming..." : "I Have Paid (UPI) — Confirm"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="submit-presc-btn"
                      onClick={handleSelectCashPayment}
                      disabled={isBooking}
                    >
                      {isBooking ? "Saving..." : "Confirm Cash at Reception"}
                    </button>
                  )}
                </div>
              </div>
            ) : paymentStep === "cashPending" ? (
              <div className="upi-success-body">
                <div
                  className="upi-green-tick"
                  aria-hidden="true"
                  style={{ background: "#fef3c7", color: "#b45309" }}
                >
                  💵
                </div>
                <h4>Cash Payment Requested</h4>
                <p className="upi-success-sub">
                  Invoice <strong>{payingInvoice?.invoice_no || "Pending"}</strong> • Mode: <strong>Cash</strong>
                </p>

                <div className="upi-summary-box">
                  <div><span>Patient Name</span><strong>{patientDisplayName}</strong></div>
                  <div><span>Doctor Name</span><strong>{payingAppointment?.doctorName || payingInvoice?.doctor_name || "OPD Consultation"}</strong></div>
                  <div><span>Amount Due at Reception</span><strong className="upi-fee-highlight">₹{activePayFee}</strong></div>
                  <div><span>Status</span><strong>Pending Reception Confirmation</strong></div>
                </div>

                <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "14px", lineHeight: 1.5 }}>
                  Please pay <strong>₹{activePayFee}</strong> in cash at Reception Desk. Once the receptionist marks it Paid, you can download your official Invoice PDF from <strong>My Appointments</strong> or <strong>Bills & Invoices</strong>.
                </p>

                <div className="upi-modal-actions">
                  <button
                    type="button"
                    className="submit-presc-btn"
                    onClick={() => {
                      setPaymentModalOpen(false);
                      setActiveTab("billing");
                    }}
                  >
                    View Bills & Invoices
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    style={{ marginTop: 0 }}
                    onClick={() => setPaymentModalOpen(false)}
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              paidReceipt && (
                <div className="upi-success-body">
                  <div className="upi-green-tick" aria-hidden="true">✓</div>
                  <h4>OPD Payment Confirmed!</h4>
                  <p className="upi-success-sub">
                    Invoice <strong>{paidReceipt.invoiceNo}</strong> • Booking <strong>{paidReceipt.bookingRef}</strong>
                  </p>

                  <div className="upi-summary-box">
                    <div><span>Patient Name</span><strong>{paidReceipt.patientName}</strong></div>
                    <div><span>Doctor Name</span><strong>{paidReceipt.doctorName}</strong></div>
                    <div><span>Fee Paid</span><strong className="upi-fee-highlight">₹{paidReceipt.fee}</strong></div>
                    <div><span>Appointment</span><strong>{paidReceipt.date} • {paidReceipt.time}</strong></div>
                  </div>

                  <div className="upi-modal-actions">
                    <button
                      type="button"
                      className="submit-presc-btn"
                      onClick={() => handleDownloadBill(paidReceipt)}
                    >
                      ⬇ Download Invoice PDF
                    </button>
                    <button
                      type="button"
                      className="secondary-button"
                      style={{ marginTop: 0 }}
                      onClick={() => {
                        setPaymentModalOpen(false);
                        setActiveTab("appointments");
                      }}
                    >
                      Done
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Edit Patient Profile Modal */}
      {editProfileOpen && (
        <div className="upi-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-prof-title">
          <div className="upi-modal-card">
            <div className="upi-modal-header">
              <h3 id="edit-prof-title">Update Patient Profile</h3>
              <button
                type="button"
                className="upi-modal-close"
                onClick={() => setEditProfileOpen(false)}
                aria-label="Close edit profile modal"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSavePatientProfile} className="upi-modal-body prescription-form">
              <div className="form-group">
                <label htmlFor="prof-name">Full Name</label>
                <input id="prof-name" type="text" value={profName} onChange={(e) => setProfName(e.target.value)} required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="prof-age">Age</label>
                  <input id="prof-age" type="number" min="0" value={profAge} onChange={(e) => setProfAge(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="prof-gender">Gender</label>
                  <select id="prof-gender" value={profGender} onChange={(e) => setProfGender(e.target.value)}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="prof-blood">Blood Group</label>
                  <select id="prof-blood" value={profBlood} onChange={(e) => setProfBlood(e.target.value)}>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="prof-contact">Contact Number</label>
                <input id="prof-contact" type="text" placeholder="+91 9876543210" value={profContact} onChange={(e) => setProfContact(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="prof-address">Address</label>
                <textarea id="prof-address" rows={2} placeholder="House no, Street, City" value={profAddress} onChange={(e) => setProfAddress(e.target.value)} />
              </div>
              <div className="upi-modal-actions">
                <button type="button" className="secondary-button" style={{ marginTop: 0 }} onClick={() => setEditProfileOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="submit-presc-btn" disabled={isSavingProfile}>
                  {isSavingProfile ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reschedule Appointment Modal */}
      {rescheduleApt && (
        <div className="upi-modal-backdrop" role="dialog" aria-modal="true">
          <div className="upi-modal-card">
            <div className="upi-modal-header">
              <h3>Reschedule Appointment ({rescheduleApt.id})</h3>
              <button type="button" className="upi-modal-close" onClick={() => setRescheduleApt(null)}>✕</button>
            </div>
            <form
              className="upi-modal-body prescription-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!reschedDate || !reschedTime) return;
                const updated = await crmService.updateAppointmentDetails(rescheduleApt.id, {
                  date: reschedDate,
                  time_slot: reschedTime,
                });
                setAppointments((prev) =>
                  prev.map((a) =>
                    a.id === rescheduleApt.id
                      ? { ...a, date: updated.date, time: updated.time_slot }
                      : a
                  )
                );
                setRescheduleApt(null);
              }}
            >
              <div className="form-group">
                <label>New Date</label>
                <input type="date" min={todayDate} value={reschedDate} onChange={(e) => setReschedDate(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>New Time Slot</label>
                <select value={reschedTime} onChange={(e) => setReschedTime(e.target.value)} required>
                  <option value="09:30 AM">09:30 AM - Morning Slot</option>
                  <option value="11:00 AM">11:00 AM - Morning Slot</option>
                  <option value="02:30 PM">02:30 PM - Afternoon Slot</option>
                  <option value="04:30 PM">04:30 PM - Evening Slot</option>
                </select>
              </div>
              <div className="upi-modal-actions">
                <button type="button" className="secondary-button" style={{ marginTop: 0 }} onClick={() => setRescheduleApt(null)}>Cancel</button>
                <button type="submit" className="submit-presc-btn">Confirm Reschedule</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Doctor Rating & Feedback Modal */}
      {feedbackApt && (
        <div className="upi-modal-backdrop" role="dialog" aria-modal="true">
          <div className="upi-modal-card">
            <div className="upi-modal-header">
              <h3>Rate {feedbackApt.doctorName}</h3>
              <button type="button" className="upi-modal-close" onClick={() => setFeedbackApt(null)}>✕</button>
            </div>
            <form
              className="upi-modal-body prescription-form"
              onSubmit={async (e) => {
                e.preventDefault();
                await crmService.createFeedback({
                  patient_username: effectiveUsername || undefined,
                  patient_name: patientDisplayName,
                  doctor_name: feedbackApt.doctorName,
                  appointment_ref: feedbackApt.id,
                  rating: fbRating,
                  comment: fbComment.trim(),
                });
                setFbSuccessMsg("Thank you! Your review has been submitted.");
                setTimeout(() => {
                  setFbSuccessMsg("");
                  setFeedbackApt(null);
                }, 1400);
              }}
            >
              {fbSuccessMsg && <div className="alert-banner success-alert">✅ {fbSuccessMsg}</div>}
              <div className="form-group">
                <label>Rating</label>
                <select value={fbRating} onChange={(e) => setFbRating(Number(e.target.value))}>
                  <option value={5}>★★★★★ (5 - Excellent)</option>
                  <option value={4}>★★★★☆ (4 - Very Good)</option>
                  <option value={3}>★★★☆☆ (3 - Good)</option>
                  <option value={2}>★★☆☆☆ (2 - Fair)</option>
                  <option value={1}>★☆☆☆☆ (1 - Poor)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Your Experience / Comment</label>
                <textarea rows={3} placeholder="Share how your consultation went..." value={fbComment} onChange={(e) => setFbComment(e.target.value)} />
              </div>
              <div className="upi-modal-actions">
                <button type="button" className="secondary-button" style={{ marginTop: 0 }} onClick={() => setFeedbackApt(null)}>Cancel</button>
                <button type="submit" className="submit-presc-btn">Submit Review</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientDashboard;
