import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { adminService } from "../service/adminService";
import {
  crmService,
  type AppointmentRecord,
  type BedRequestRecord,
  type BedWardRecord,
  type CreateInvoicePayload,
  type InvoiceRecord,
  type MedicineRecord,
} from "../service/crmService";
import { getApiErrorMessage } from "../service/api";
import { getEffectiveUsername } from "../utils/roleUtils";
import "./ReceptionistDashboard.css";
import logoImg from "../assets/Hospital CRM Healthcare Logo (1).png";
import ThemeToggle from "../components/ThemeToggle";
import type { DoctorProfile, PatientProfile } from "../types/admin";

interface OPDToken {
  tokenNumber: string;
  patientName: string;
  age: number;
  gender: string;
  doctorAssigned: string;
  status: "Checked In" | "In OPD" | "Completed";
  priority: "Normal" | "Urgent";
  timeIssued: string;
}

export const ReceptionistDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const effectiveUsername = getEffectiveUsername(user);
  const [activeTab, setActiveTab] = useState<"tokens" | "requests" | "newWalkIn" | "billing" | "beds" | "pharmacy" | "doctors">("tokens");

  // Dynamic API Doctors List
  const [doctorsList, setDoctorsList] = useState<DoctorProfile[]>([]);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState<boolean>(false);

  // Dynamic OPD Tokens, Appointment Requests, Beds & Invoices
  const [tokensList, setTokensList] = useState<OPDToken[]>([]);
  const [opdRequests, setOpdRequests] = useState<AppointmentRecord[]>([]);
  const [bedsList, setBedsList] = useState<BedWardRecord[]>([]);
  const [bedRequests, setBedRequests] = useState<BedRequestRecord[]>([]);
  const [selectedBedForRequest, setSelectedBedForRequest] = useState<Record<string, string>>({});
  const [bedActionMsg, setBedActionMsg] = useState("");
  const [bedActionError, setBedActionError] = useState("");
  const [bedAssignPatient, setBedAssignPatient] = useState<Record<string, string>>({});

  // Pharmacy / Medicine Inventory State (Receptionist & Admin editable)
  const [medicinesList, setMedicinesList] = useState<MedicineRecord[]>([]);
  const [medSearchQuery, setMedSearchQuery] = useState("");
  const [newMedName, setNewMedName] = useState("");
  const [newMedCat, setNewMedCat] = useState("General");
  const [newMedQty, setNewMedQty] = useState("50");
  const [newMedPrice, setNewMedPrice] = useState("50");
  const [newMedExpiry, setNewMedExpiry] = useState("2027-12-31");
  const [newMedSupplier, setNewMedSupplier] = useState("Cipla Health");
  const [medMsg, setMedMsg] = useState("");
  const [medError, setMedError] = useState("");
  const [editingMedicine, setEditingMedicine] = useState<MedicineRecord | null>(null);
  const [editMedName, setEditMedName] = useState("");
  const [editMedCat, setEditMedCat] = useState("");
  const [editMedQty, setEditMedQty] = useState("0");
  const [editMedPrice, setEditMedPrice] = useState("0");
  const [editMedExpiry, setEditMedExpiry] = useState("");
  const [editMedSupplier, setEditMedSupplier] = useState("");
  const [isSavingMedEdit, setIsSavingMedEdit] = useState(false);
  const [invoicesList, setInvoicesList] = useState<InvoiceRecord[]>([]);
  const [requestActionMsg, setRequestActionMsg] = useState("");

  // Billing Form State
  const [patientsList, setPatientsList] = useState<PatientProfile[]>([]);
  const [billPatientUserId, setBillPatientUserId] = useState("");
  const [billPatientName, setBillPatientName] = useState("");
  const [billDoctorName, setBillDoctorName] = useState("");
  const [billDesc, setBillDesc] = useState("OPD Consultation");
  const [billConsultFee, setBillConsultFee] = useState("500");
  const [billLabFee, setBillLabFee] = useState("0");
  const [billMedicineFee, setBillMedicineFee] = useState("0");
  const [billRoomFee, setBillRoomFee] = useState("0");
  const [billDiscount, setBillDiscount] = useState("0");
  const [billTaxPercent, setBillTaxPercent] = useState("0");
  const [billMethod, setBillMethod] = useState("UPI");
  const [billStatus, setBillStatus] = useState<"Pending" | "Paid">("Paid");
  const [billMsg, setBillMsg] = useState("");
  const [billError, setBillError] = useState("");
  const [isCreatingBill, setIsCreatingBill] = useState(false);

  // New Walk-in Registration State
  const [walkInName, setWalkInName] = useState("");
  const [walkInAge, setWalkInAge] = useState("");
  const [walkInGender, setWalkInGender] = useState("Male");
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [priority, setPriority] = useState<"Normal" | "Urgent">("Normal");
  const [tokenCreatedMsg, setTokenCreatedMsg] = useState("");

  const fetchDoctors = async () => {
    setIsLoadingDoctors(true);
    try {
      const data = await adminService.getDoctorData();
      setDoctorsList(data || []);
    } catch (err) {
      console.warn("Failed to fetch doctors list:", getApiErrorMessage(err));
    } finally {
      setIsLoadingDoctors(false);
    }
  };

  const fetchOPDTokens = async () => {
    try {
      const [data, invData, aptData, bedData, patData, bedReqData, medData] = await Promise.all([
        crmService.getOPDTokens(),
        crmService.getInvoices(),
        crmService.getAppointments(),
        crmService.getBeds().catch(() => []),
        adminService.getPatientData().catch(() => []),
        crmService.getBedRequests().catch(() => []),
        crmService.getMedicines().catch(() => []),
      ]);
      setTokensList(
        data.map((t) => ({
          tokenNumber: t.token_number,
          patientName: t.patient_name,
          age: t.age,
          gender: t.gender,
          doctorAssigned: t.doctor_assigned,
          status: t.status,
          priority: t.priority,
          timeIssued: t.time_issued,
        }))
      );
      setInvoicesList(invData || []);
      setOpdRequests(aptData || []);
      setBedsList(bedData || []);
      setPatientsList(patData || []);
      setBedRequests(bedReqData || []);
      setMedicinesList(medData || []);
    } catch (err) {
      console.warn("Failed to fetch OPD tokens/invoices:", getApiErrorMessage(err));
    }
  };

  const handleReassignDoctor = async (refId: string, newDoctorName: string) => {
    const matchedDoc = doctorsList.find((d) => d.doctor_name === newDoctorName);
    const speciality = matchedDoc?.doctor_type || "Specialist";
    setOpdRequests((prev) =>
      prev.map((a) =>
        a.ref_id === refId ? { ...a, doctor_name: newDoctorName, speciality } : a
      )
    );
    try {
      await crmService.updateAppointmentDetails(refId, {
        doctor_name: newDoctorName,
        speciality,
      });
      setRequestActionMsg(`Doctor updated to ${newDoctorName} for ${refId}`);
      setTimeout(() => setRequestActionMsg(""), 2200);
    } catch (err) {
      console.warn("Failed to reassign doctor:", getApiErrorMessage(err));
    }
  };

  const handleApproveOpdRequest = async (apt: AppointmentRecord) => {
    try {
      const matchedDoc = doctorsList.find((d) => d.doctor_name === apt.doctor_name);
      const consultFee =
        matchedDoc && matchedDoc.consultation_fee > 0 ? matchedDoc.consultation_fee : 500;

      const updated = await crmService.updateAppointmentDetails(apt.ref_id, {
        doctor_name: apt.doctor_name,
        speciality: apt.speciality,
        status: "Approved",
      });

      const billReq = await crmService.createInvoice({
        appointment_ref: apt.ref_id,
        patient_username: apt.patient_username,
        patient_name: apt.patient_name || apt.patient_username || "Patient",
        doctor_name: apt.doctor_name,
        department: apt.speciality,
        description: apt.reason
          ? `OPD Fee (${apt.date}) — ${apt.reason}`
          : `OPD Consultation (${apt.date})`,
        consultation_fee: consultFee,
        lab_charges: 0,
        payment_method: "Pending Selection",
        payment_status: "Pending",
      });

      setOpdRequests((prev) =>
        prev.map((a) => (a.ref_id === apt.ref_id ? updated : a))
      );
      setInvoicesList((prev) => {
        const exists = prev.some((inv) => inv.invoice_no === billReq.invoice_no);
        return exists
          ? prev.map((inv) => (inv.invoice_no === billReq.invoice_no ? billReq : inv))
          : [billReq, ...prev];
      });
      setRequestActionMsg(
        `Approved ${apt.ref_id}! Fee request (${billReq.invoice_no} • ₹${consultFee}) sent to patient.`
      );
      setTimeout(() => setRequestActionMsg(""), 3000);
    } catch (err) {
      setBillError(getApiErrorMessage(err));
    }
  };

  const handleRejectOpdRequest = async (refId: string) => {
    try {
      const updated = await crmService.updateAppointmentStatus(refId, "Cancelled");
      setOpdRequests((prev) =>
        prev.map((a) => (a.ref_id === refId ? updated : a))
      );
    } catch (err) {
      console.warn("Failed to cancel OPD request:", getApiErrorMessage(err));
    }
  };

  const billSubTotal =
    (parseFloat(billConsultFee) || 0) +
    (parseFloat(billLabFee) || 0) +
    (parseFloat(billMedicineFee) || 0) +
    (parseFloat(billRoomFee) || 0);
  const billNet = Math.max(0, billSubTotal - (parseFloat(billDiscount) || 0));
  const billEstimatedTotal = billNet + (billNet * (parseFloat(billTaxPercent) || 0)) / 100;

  const buildInvoicePayloadFromForm = (): CreateInvoicePayload | null => {
    setBillError("");
    setBillMsg("");
    if (!billPatientName.trim()) {
      setBillError("Patient name is required.");
      return null;
    }
    if (billEstimatedTotal <= 0) {
      setBillError("Invoice total amount must be greater than ₹0.");
      return null;
    }
    const matchedPatient = patientsList.find((p) => String(p.user_id) === billPatientUserId);
    const matchedDoctor = doctorsList.find((d) => d.doctor_name === billDoctorName);
    return {
      patient_name: billPatientName.trim(),
      patient_age: matchedPatient?.age || undefined,
      patient_gender: matchedPatient?.gender !== "N/A" ? matchedPatient?.gender : undefined,
      patient_phone: matchedPatient?.contact_number || undefined,
      doctor_name: billDoctorName,
      department: matchedDoctor?.doctor_type || undefined,
      description: billDesc.trim() || "OPD Consultation",
      consultation_fee: parseFloat(billConsultFee) || 0,
      lab_charges: parseFloat(billLabFee) || 0,
      medicine_charges: parseFloat(billMedicineFee) || 0,
      room_charges: parseFloat(billRoomFee) || 0,
      discount: parseFloat(billDiscount) || 0,
      tax_percent: parseFloat(billTaxPercent) || 0,
      payment_method: billMethod,
      payment_status: billStatus,
    };
  };

  const handleInstantSlipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleInstantInvoiceSlip("download");
  };

  const handleInstantInvoiceSlip = async (mode: "download" | "print") => {
    const payload = buildInvoicePayloadFromForm();
    if (!payload) return;

    setIsCreatingBill(true);
    try {
      if (mode === "download") {
        await crmService.downloadInstantInvoiceSlipPDF(payload);
      } else {
        await crmService.printInstantInvoiceSlipPDF(payload);
      }
      setBillMsg(
        `Instant A4 Fee Slip PDF for "${billPatientName.trim()}" ${
          mode === "download" ? "downloaded" : "opened for A4 print"
        } — NOT saved to DB.`
      );
      setTimeout(() => setBillMsg(""), 3500);
    } catch (err) {
      setBillError(getApiErrorMessage(err));
    } finally {
      setIsCreatingBill(false);
    }
  };

  const handleInvoicePdfAction = async (invoiceNo: string, mode: "download" | "print") => {
    setBillError("");
    try {
      if (mode === "download") {
        await crmService.downloadInvoicePDF(invoiceNo);
      } else {
        await crmService.printInvoicePDF(invoiceNo);
      }
    } catch (err) {
      setBillError(getApiErrorMessage(err));
    }
  };

  const handleMarkInvoicePaid = async (invoiceNo: string, preferredMethod?: string) => {
    setBillError("");
    const method =
      preferredMethod && preferredMethod !== "Pending Selection" ? preferredMethod : "Cash";
    try {
      const updated = await crmService.markInvoicePaid(invoiceNo, method);
      setInvoicesList((prev) =>
        prev.map((inv) => (inv.invoice_no === invoiceNo ? updated : inv))
      );
      if (updated.appointment_ref) {
        setOpdRequests((prev) =>
          prev.map((a) =>
            a.ref_id === updated.appointment_ref ? { ...a, status: "Confirmed" } : a
          )
        );
      }
      setBillMsg(`Invoice ${updated.invoice_no} marked Paid (${updated.payment_method})! Invoice PDF ready.`);
      setTimeout(() => setBillMsg(""), 3000);
    } catch (err) {
      setBillError(getApiErrorMessage(err));
    }
  };

  const handleApproveBedRequest = async (req: BedRequestRecord) => {
    setBedActionError("");
    setBedActionMsg("");
    const bedNumber = selectedBedForRequest[req.request_id];
    if (!bedNumber) {
      setBedActionError(`Please select an available bed for ${req.patient_name} first.`);
      return;
    }
    try {
      const result = await crmService.approveBedRequest(req.request_id, bedNumber);
      setBedRequests((prev) =>
        prev.map((r) => (r.request_id === req.request_id ? result.request : r))
      );
      setBedsList((prev) =>
        prev.map((b) => (b.bed_number === result.bed.bed_number ? result.bed : b))
      );
      setBedActionMsg(`Approved! Bed ${result.bed.bed_number} assigned to ${req.patient_name}.`);
      setTimeout(() => setBedActionMsg(""), 3000);
    } catch (err) {
      setBedActionError(getApiErrorMessage(err));
    }
  };

  const handleRejectBedRequest = async (reqId: string) => {
    setBedActionError("");
    setBedActionMsg("");
    try {
      const updated = await crmService.rejectBedRequest(reqId);
      setBedRequests((prev) => prev.map((r) => (r.request_id === reqId ? updated : r)));
      setBedActionMsg(`Bed request ${reqId} declined.`);
      setTimeout(() => setBedActionMsg(""), 2500);
    } catch (err) {
      setBedActionError(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchDoctors();
      void fetchOPDTokens();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleStatusChange = async (tokenNumber: string, newStatus: OPDToken["status"]) => {
    setTokensList((prev) =>
      prev.map((t) => (t.tokenNumber === tokenNumber ? { ...t, status: newStatus } : t))
    );
    try {
      await crmService.updateOPDTokenStatus(tokenNumber, newStatus);
    } catch (err) {
      console.warn("Failed to update OPD token status:", getApiErrorMessage(err));
    }
  };

  const handleIssueToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkInName || !walkInAge || !selectedDoctor) return;

    try {
      const saved = await crmService.createOPDToken({
        patient_name: walkInName.trim(),
        age: parseInt(walkInAge, 10) || 25,
        gender: walkInGender,
        doctor_assigned: selectedDoctor,
        priority,
      });

      const newToken: OPDToken = {
        tokenNumber: saved.token_number,
        patientName: saved.patient_name,
        age: saved.age,
        gender: saved.gender,
        doctorAssigned: saved.doctor_assigned,
        status: saved.status,
        priority: saved.priority,
        timeIssued: saved.time_issued,
      };

      setTokensList((prev) => [newToken, ...prev]);
      setTokenCreatedMsg(`Token ${newToken.tokenNumber} issued to ${walkInName}!`);

      setTimeout(() => {
        setTokenCreatedMsg("");
        setWalkInName("");
        setWalkInAge("");
        setSelectedDoctor("");
        setPriority("Normal");
        setActiveTab("tokens");
      }, 1500);
    } catch (err) {
      setTokenCreatedMsg(`Error: ${getApiErrorMessage(err)}`);
    }
  };

  return (
    <div className="dashboard-layout receptionist-theme">
      {/* Top Navbar */}
      <header className="dashboard-header">
        <div className="brand-section">
          <img src={logoImg} alt="Hospital CRM Logo" style={{ height: "38px", width: "auto", objectFit: "contain", borderRadius: "6px" }} />
          <div className="brand-badge reception-badge">💁‍♀️ Reception Desk</div>
          <h2>Hospital CRM</h2>
        </div>

        <div className="user-profile-section">
          <div className="opd-counter-badge">
            🖥️ Counter: <strong>Desk 01 (Main Lobby)</strong>
          </div>

          <div className="logged-in-profile-badge">
            <div className="profile-badge-avatar reception">
              {effectiveUsername ? effectiveUsername.charAt(0).toUpperCase() : "R"}
            </div>
            <div className="profile-badge-text">
              <span className="profile-badge-label">Logged In</span>
              <span className="profile-badge-username">@{effectiveUsername || "reception"}</span>
            </div>
            <span className="profile-badge-role reception">Receptionist</span>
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
              className={`menu-item ${activeTab === "tokens" ? "active" : ""}`}
              onClick={() => setActiveTab("tokens")}
            >
              🎫 Active OPD Tokens ({tokensList.length})
            </button>
            <button
              className={`menu-item ${activeTab === "requests" ? "active" : ""}`}
              onClick={() => setActiveTab("requests")}
            >
              📋 OPD Requests ({opdRequests.filter((a) => a.status === "Pending Approval").length})
            </button>
            <button
              className={`menu-item ${activeTab === "newWalkIn" ? "active" : ""}`}
              onClick={() => setActiveTab("newWalkIn")}
            >
              ➕ Issue Walk-in Token
            </button>
            <button
              className={`menu-item ${activeTab === "billing" ? "active" : ""}`}
              onClick={() => setActiveTab("billing")}
            >
              💳 Billing &amp; Invoices ({invoicesList.length})
            </button>
            <button
              className={`menu-item ${activeTab === "beds" ? "active" : ""}`}
              onClick={() => setActiveTab("beds")}
            >
              🛏️ Bed Allocation ({bedRequests.filter((r) => r.status === "Pending").length} Req • {bedsList.filter((b) => b.status === "Available").length} Free)
            </button>
            <button
              className={`menu-item ${activeTab === "pharmacy" ? "active" : ""}`}
              onClick={() => setActiveTab("pharmacy")}
            >
              💊 Pharmacy Stock ({medicinesList.length})
            </button>
            <button
              className={`menu-item ${activeTab === "doctors" ? "active" : ""}`}
              onClick={() => setActiveTab("doctors")}
            >
              👨‍⚕️ Doctor Duty Status ({doctorsList.length})
            </button>
          </nav>

          <div className="quick-stats-box">
            <h4>OPD Desk Overview</h4>
            <div className="stat-mini">
              <span>Tokens Issued:</span>
              <strong>{tokensList.length}</strong>
            </div>
            <div className="stat-mini">
              <span>In Queue:</span>
              <strong>{tokensList.filter((t) => t.status === "Checked In").length}</strong>
            </div>
            <div className="stat-mini">
              <span>Urgent Cases:</span>
              <strong>{tokensList.filter((t) => t.priority === "Urgent").length}</strong>
            </div>
          </div>

          <div className="sidebar-user-footer">
            <div className="sidebar-user-avatar reception">
              {effectiveUsername ? effectiveUsername.charAt(0).toUpperCase() : "R"}
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-label">Logged In Receptionist</span>
              <span className="sidebar-user-username">@{effectiveUsername || "reception"}</span>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main className="dashboard-main">
          <div className="crm-hero-banner">
            <div className="crm-hero-text">
              <span className="crm-hero-eyebrow">Front Desk &amp; Triage</span>
              <h1>Reception Operations — Desk 01</h1>
              <p>
                Issue walk-in OPD queue tokens, monitor doctor availability, and
                manage patient billing &amp; receipts.
              </p>
            </div>
            <div className="crm-hero-actions">
              <button
                type="button"
                className="crm-primary-cta"
                onClick={() => setActiveTab("newWalkIn")}
              >
                + Issue Walk-in Token
              </button>
              <button
                type="button"
                className="crm-secondary-cta"
                onClick={() => setActiveTab("billing")}
              >
                Billing &amp; Invoices ({invoicesList.length})
              </button>
            </div>
          </div>

          {/* Top Metrics Cards */}
          <div className="stats-grid">
            <div className="stat-card blue">
              <div className="stat-icon">🎫</div>
              <div className="stat-content">
                <h3>{tokensList.length}</h3>
                <p>Today's OPD Tokens</p>
              </div>
            </div>

            <div className="stat-card orange">
              <div className="stat-icon">⌛</div>
              <div className="stat-content">
                <h3>{tokensList.filter((t) => t.status === "Checked In").length}</h3>
                <p>Waiting in Lobby</p>
              </div>
            </div>

            <div className="stat-card green">
              <div className="stat-icon">👨‍⚕️</div>
              <div className="stat-content">
                <h3>{doctorsList.length}</h3>
                <p>Available Doctors</p>
              </div>
            </div>
          </div>

          {/* Tab 1: OPD Tokens Queue */}
          {activeTab === "tokens" && (() => {
            const nowServing = tokensList.find((t) => t.status === "In OPD");
            const nextWaiting = tokensList.find((t) => t.status === "Checked In");
            return (
            <section className="dashboard-section">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "14px",
                  marginBottom: "20px",
                }}
              >
                <div style={{ padding: "14px 18px", borderRadius: "12px", background: "var(--success-bg)", border: "1px solid var(--success-border)" }}>
                  <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--success-text)" }}>
                    📢 Now Serving (In OPD)
                  </div>
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "var(--text-primary)", marginTop: "4px" }}>
                    {nowServing ? `${nowServing.tokenNumber} — ${nowServing.patientName}` : "No active consultation"}
                  </div>
                </div>
                <div style={{ padding: "14px 18px", borderRadius: "12px", background: "var(--primary-light)", border: "1px solid rgba(37, 99, 235, 0.25)" }}>
                  <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--primary-dark)" }}>
                    ⏳ Next in Queue
                  </div>
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "var(--text-primary)", marginTop: "4px" }}>
                    {nextWaiting ? `${nextWaiting.tokenNumber} — ${nextWaiting.patientName}` : "Queue is clear"}
                  </div>
                </div>
              </div>
              <div className="section-header">
                <div>
                  <h3>Live OPD Queue Management</h3>
                  <div className="tab-account-badge">
                    💁‍♀️ Desk Operator: <strong>@{effectiveUsername || "reception"}</strong>
                  </div>
                </div>
                <button
                  className="submit-presc-btn"
                  onClick={() => setActiveTab("newWalkIn")}
                  style={{ padding: "8px 16px", fontSize: "13px" }}
                >
                  + Issue New Token
                </button>
              </div>

              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Token No.</th>
                      <th>Patient Name</th>
                      <th>Age / Gender</th>
                      <th>Assigned Doctor</th>
                      <th>Time Issued</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tokensList.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="empty-state">
                          No OPD tokens issued yet for today.
                        </td>
                      </tr>
                    ) : (
                      tokensList.map((t) => (
                        <tr key={t.tokenNumber}>
                          <td><strong>{t.tokenNumber}</strong></td>
                          <td>{t.patientName}</td>
                          <td>{t.age} Yrs / {t.gender}</td>
                          <td>{t.doctorAssigned}</td>
                          <td>{t.timeIssued}</td>
                          <td>
                            <span className={`pill-tag ${t.priority === "Urgent" ? "follow-up" : "new-checkup"}`}>
                              {t.priority}
                            </span>
                          </td>
                          <td>
                            <span className={`status-tag ${t.status.toLowerCase().replace(" ", "-")}`}>
                              {t.status}
                            </span>
                          </td>
                          <td>
                            <div className="action-buttons-group">
                              {t.status === "Checked In" && (
                                <button
                                  className="action-btn start"
                                  onClick={() => handleStatusChange(t.tokenNumber, "In OPD")}
                                >
                                  Send to OPD
                                </button>
                              )}
                              {t.status === "In OPD" && (
                                <button
                                  className="action-btn complete"
                                  onClick={() => handleStatusChange(t.tokenNumber, "Completed")}
                                >
                                  Complete
                                </button>
                              )}
                              <button
                                type="button"
                                className="action-btn"
                                style={{ background: "var(--primary-light)", color: "var(--primary-dark)", border: "none" }}
                                onClick={() => {
                                  setBillPatientName(t.patientName);
                                  setBillDoctorName(t.doctorAssigned);
                                  const doc = doctorsList.find((d) => d.doctor_name === t.doctorAssigned);
                                  if (doc && doc.consultation_fee > 0) {
                                    setBillConsultFee(String(doc.consultation_fee));
                                  }
                                  setActiveTab("billing");
                                }}
                              >
                                💳 Bill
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
            );
          })()}

          {/* Tab: OPD Appointment Requests (Approve & Reassign Doctor) */}
          {activeTab === "requests" && (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>Patient OPD Booking Requests</h3>
                  <div className="tab-account-badge">
                    📋 Approve bookings or reassign doctor before patient UPI payment
                  </div>
                </div>
                <button
                  type="button"
                  className="action-btn complete"
                  onClick={fetchOPDTokens}
                >
                  ↻ Refresh
                </button>
              </div>

              {requestActionMsg && (
                <div className="alert-banner success-alert" role="status" aria-live="polite">
                  ✅ {requestActionMsg}
                </div>
              )}

              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Ref #</th>
                      <th>Patient</th>
                      <th>Date &amp; Slot</th>
                      <th>Reason</th>
                      <th>Assigned Doctor (Editable)</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {opdRequests.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="empty-state">
                          No patient OPD requests yet.
                        </td>
                      </tr>
                    ) : (
                      opdRequests.map((apt) => (
                        <tr key={apt.ref_id}>
                          <td><strong>{apt.ref_id}</strong></td>
                          <td>
                            <div><strong>{apt.patient_name || apt.patient_username}</strong></div>
                            <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>@{apt.patient_username}</div>
                          </td>
                          <td>
                            <div>{apt.date}</div>
                            <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>{apt.time_slot}</div>
                          </td>
                          <td>{apt.reason || "General OPD"}</td>
                          <td>
                            <select
                              value={apt.doctor_name}
                              onChange={(e) => handleReassignDoctor(apt.ref_id, e.target.value)}
                              disabled={apt.status === "Completed" || apt.status === "Cancelled"}
                              style={{ padding: "6px 10px", borderRadius: "8px", border: "1px solid var(--border-input)", background: "var(--bg-card)", color: "var(--text-primary)" }}
                            >
                              {doctorsList.every((d) => d.doctor_name !== apt.doctor_name) && (
                                <option value={apt.doctor_name}>{apt.doctor_name}</option>
                              )}
                              {doctorsList.map((doc) => (
                                <option key={doc.id} value={doc.doctor_name}>
                                  {doc.doctor_name} ({doc.doctor_type})
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <span className={`status-tag ${apt.status.toLowerCase().replace(/\s+/g, "-")}`}>
                              {apt.status}
                            </span>
                          </td>
                          <td>
                            {apt.status === "Pending Approval" ? (
                              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                <button
                                  type="button"
                                  className="action-btn start"
                                  onClick={() => handleApproveOpdRequest(apt)}
                                >
                                  ✓ Approve
                                </button>
                                <button
                                  type="button"
                                  className="action-btn"
                                  style={{ background: "var(--danger-bg)", color: "var(--danger-text)", border: "1px solid var(--danger-border)" }}
                                  onClick={() => handleRejectOpdRequest(apt.ref_id)}
                                >
                                  ✕ Reject
                                </button>
                              </div>
                            ) : (() => {
                              const linkedInv = invoicesList.find((inv) => inv.appointment_ref === apt.ref_id);
                              if (linkedInv && linkedInv.payment_status === "Paid") {
                                return (
                                  <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                                    <span className="status-tag completed">Paid ({linkedInv.payment_method})</span>
                                    <button
                                      type="button"
                                      className="action-btn complete"
                                      onClick={() => handleInvoicePdfAction(linkedInv.invoice_no, "download")}
                                    >
                                      ⬇ Invoice PDF
                                    </button>
                                  </div>
                                );
                              }
                              if (linkedInv && linkedInv.payment_status === "Pending") {
                                return (
                                  <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                                    <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                                      {linkedInv.payment_method === "Cash"
                                        ? "💵 Cash Selected"
                                        : "Awaiting Patient Payment"}
                                    </span>
                                    {linkedInv.payment_method === "Cash" && (
                                      <button
                                        type="button"
                                        className="action-btn start"
                                        onClick={() => handleMarkInvoicePaid(linkedInv.invoice_no, "Cash")}
                                      >
                                        ✓ Mark Cash Paid
                                      </button>
                                    )}
                                  </div>
                                );
                              }
                              return (
                                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                                  {apt.status === "Approved" ? "Awaiting Payment" : apt.status}
                                </span>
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

          {/* Tab 2: Issue Walk-in Token */}
          {activeTab === "newWalkIn" && (
            <section className="dashboard-section form-section">
              <div>
                <h3>Register Walk-in OPD Patient</h3>
                <div className="tab-account-badge">
                  🎫 Token Issued By: <strong>@{effectiveUsername || "reception"}</strong>
                </div>
              </div>

              {tokenCreatedMsg && (
                <div className="alert-banner success-alert">
                  ✅ {tokenCreatedMsg}
                </div>
              )}

              <form onSubmit={handleIssueToken} className="prescription-form">
                <div className="form-group">
                  <label>Patient Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Kumar"
                    value={walkInName}
                    onChange={(e) => setWalkInName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Age</label>
                    <input
                      type="number"
                      placeholder="e.g. 35"
                      value={walkInAge}
                      onChange={(e) => setWalkInAge(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Gender</label>
                    <select
                      value={walkInGender}
                      onChange={(e) => setWalkInGender(e.target.value)}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Assign Doctor</label>
                    <select
                      value={selectedDoctor}
                      onChange={(e) => setSelectedDoctor(e.target.value)}
                      required
                    >
                      <option value="" disabled>Select Doctor from Database</option>
                      {doctorsList.length === 0 ? (
                        <option value="Dr. On Duty">General OPD Doctor</option>
                      ) : (
                        doctorsList.map((doc) => (
                          <option key={doc.id} value={doc.doctor_name}>
                            {doc.doctor_name} ({doc.doctor_type})
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Priority</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as "Normal" | "Urgent")}
                    >
                      <option value="Normal">Normal Queue</option>
                      <option value="Urgent">Urgent / Emergency</option>
                    </select>
                  </div>
                </div>

                <button type="submit" className="submit-presc-btn">
                  Issue OPD Token
                </button>
              </form>
            </section>
          )}

          {/* Tab: Billing & Invoices */}
          {activeTab === "billing" && (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>OPD Billing &amp; Invoices</h3>
                  <div className="tab-account-badge">
                    💳 Counter Billing by: <strong>@{effectiveUsername || "reception"}</strong>
                  </div>
                </div>
              </div>

              {billMsg && (
                <div className="alert-banner success-alert" role="status" aria-live="polite">
                  ✅ {billMsg}
                </div>
              )}

              {billError && (
                <div className="alert-banner" role="alert" style={{ background: "var(--danger-bg)", color: "var(--danger-text)", border: "1px solid var(--danger-border)", marginBottom: "14px", padding: "12px 16px", borderRadius: "8px" }}>
                  ⚠️ {billError}
                </div>
              )}

              <div
                style={{
                  padding: "10px 14px",
                  marginBottom: "14px",
                  borderRadius: "8px",
                  background: "rgba(15, 118, 110, 0.1)",
                  border: "1px solid rgba(15, 118, 110, 0.3)",
                  fontSize: "13px",
                  color: "var(--text-primary)",
                }}
              >
                📄 <strong>Direct Slip Generator (No DB Storage):</strong> Form data se turant A4 Fee Slip PDF generate aur print hota hai — manual slips DB mein store nahi kiye jaate.
              </div>

              <form onSubmit={handleInstantSlipSubmit} className="prescription-form" style={{ marginBottom: "28px", maxWidth: "920px" }}>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="bill-patient-select">Registered Patient (Optional)</label>
                    <select
                      id="bill-patient-select"
                      value={billPatientUserId}
                      onChange={(e) => {
                        setBillPatientUserId(e.target.value);
                        const matched = patientsList.find((p) => String(p.user_id) === e.target.value);
                        if (matched) setBillPatientName(matched.patient_name);
                      }}
                    >
                      <option value="">Walk-in / Custom Patient</option>
                      {patientsList.map((p) => (
                        <option key={p.id} value={String(p.user_id)}>
                          {p.patient_name} ({p.age ? `${p.age}y ` : ""}{p.gender})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="bill-patient">Patient Name</label>
                    <input
                      id="bill-patient"
                      type="text"
                      placeholder="Enter patient name"
                      value={billPatientName}
                      onChange={(e) => setBillPatientName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="bill-doctor">Consulting Doctor</label>
                    <select
                      id="bill-doctor"
                      value={billDoctorName}
                      onChange={(e) => {
                        setBillDoctorName(e.target.value);
                        const doc = doctorsList.find((d) => d.doctor_name === e.target.value);
                        if (doc && doc.consultation_fee > 0) {
                          setBillConsultFee(String(doc.consultation_fee));
                        }
                      }}
                    >
                      <option value="">General OPD</option>
                      {doctorsList.map((doc) => (
                        <option key={doc.id} value={doc.doctor_name}>
                          {doc.doctor_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="bill-desc">Service Description</label>
                    <input
                      id="bill-desc"
                      type="text"
                      value={billDesc}
                      onChange={(e) => setBillDesc(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="bill-consult">Consultation Fee (₹)</label>
                    <input
                      id="bill-consult"
                      type="number"
                      min="0"
                      value={billConsultFee}
                      onChange={(e) => setBillConsultFee(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="bill-lab">Lab / Diagnostics (₹)</label>
                    <input
                      id="bill-lab"
                      type="number"
                      min="0"
                      value={billLabFee}
                      onChange={(e) => setBillLabFee(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="bill-med">Medicine Charges (₹)</label>
                    <input
                      id="bill-med"
                      type="number"
                      min="0"
                      value={billMedicineFee}
                      onChange={(e) => setBillMedicineFee(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="bill-room">Room / Bed Charges (₹)</label>
                    <input
                      id="bill-room"
                      type="number"
                      min="0"
                      value={billRoomFee}
                      onChange={(e) => setBillRoomFee(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="bill-discount">Discount (₹)</label>
                    <input
                      id="bill-discount"
                      type="number"
                      min="0"
                      value={billDiscount}
                      onChange={(e) => setBillDiscount(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="bill-tax">GST / Tax (%)</label>
                    <input
                      id="bill-tax"
                      type="number"
                      min="0"
                      step="0.5"
                      value={billTaxPercent}
                      onChange={(e) => setBillTaxPercent(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="bill-method">Payment Method</label>
                    <select
                      id="bill-method"
                      value={billMethod}
                      onChange={(e) => setBillMethod(e.target.value)}
                    >
                      <option value="UPI">UPI</option>
                      <option value="Card">Card</option>
                      <option value="Cash">Cash</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="bill-status">Payment Status</label>
                    <select
                      id="bill-status"
                      value={billStatus}
                      onChange={(e) => setBillStatus(e.target.value as "Pending" | "Paid")}
                    >
                      <option value="Paid">Paid</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="submit"
                    className="submit-presc-btn"
                    style={{ background: "#0f766e" }}
                    disabled={isCreatingBill}
                  >
                    {isCreatingBill ? "Generating Slip..." : `⬇ Generate & Download Slip PDF (₹${billEstimatedTotal.toFixed(2)})`}
                  </button>
                  <button
                    type="button"
                    className="action-btn"
                    style={{ background: "var(--primary-light)", color: "var(--primary-dark)", border: "none", padding: "10px 16px", fontWeight: 600 }}
                    disabled={isCreatingBill}
                    onClick={() => handleInstantInvoiceSlip("print")}
                  >
                    🖨️ Generate &amp; Print A4
                  </button>
                </div>
              </form>

              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Invoice #</th>
                      <th>Patient</th>
                      <th>Doctor / Service</th>
                      <th>Amount</th>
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
                          <td>{inv.patient_name}</td>
                          <td>
                            <div><strong>{inv.doctor_name || "OPD"}</strong></div>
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
                                <button
                                  type="button"
                                  className="action-btn start"
                                  onClick={() => handleMarkInvoicePaid(inv.invoice_no, inv.payment_method)}
                                >
                                  {inv.payment_method === "Cash" ? "💵 Mark Cash Paid" : "✓ Mark Paid"}
                                </button>
                              ) : (
                                <>
                                  <span style={{ color: "#15803d", fontWeight: 600, fontSize: "12px" }}>✓ Paid</span>
                                  <button
                                    type="button"
                                    className="action-btn complete"
                                    onClick={() => handleInvoicePdfAction(inv.invoice_no, "download")}
                                  >
                                    ⬇ Invoice PDF
                                  </button>
                                  <button
                                    type="button"
                                    className="action-btn"
                                    style={{ background: "var(--primary-light)", color: "var(--primary-dark)", border: "none" }}
                                    onClick={() => handleInvoicePdfAction(inv.invoice_no, "print")}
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

          {/* Tab: Bed Allocation */}
          {activeTab === "beds" && (() => {
            const availableBeds = bedsList.filter((b) => b.status === "Available");
            const pendingBedRequests = bedRequests.filter((r) => r.status === "Pending");
            return (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>Hospital Bed &amp; Ward Allocation</h3>
                  <div className="tab-account-badge">
                    🛏️ Pending Doctor Requests: <strong>{pendingBedRequests.length}</strong> • Available Beds: <strong>{availableBeds.length}</strong> / {bedsList.length}
                  </div>
                </div>
                <button type="button" className="action-btn complete" onClick={fetchOPDTokens}>
                  ↻ Refresh
                </button>
              </div>

              {bedActionMsg && (
                <div className="alert-banner success-alert" role="status" aria-live="polite">
                  ✅ {bedActionMsg}
                </div>
              )}

              {bedActionError && (
                <div className="alert-banner" role="alert" style={{ background: "var(--danger-bg)", color: "var(--danger-text)", border: "1px solid var(--danger-border)", marginBottom: "14px", padding: "12px 16px", borderRadius: "8px" }}>
                  ⚠️ {bedActionError}
                </div>
              )}

              <h4 style={{ margin: "4px 0 12px" }}>
                Doctor Bed Allocation Requests ({bedRequests.length})
              </h4>
              <div className="table-responsive" style={{ marginBottom: "28px" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Req ID</th>
                      <th>Patient</th>
                      <th>Requested By</th>
                      <th>Preferred Ward</th>
                      <th>Priority</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th>Approve &amp; Assign Bed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bedRequests.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="empty-state">
                          No bed allocation requests from doctors yet.
                        </td>
                      </tr>
                    ) : (
                      bedRequests.map((req) => (
                        <tr key={req.request_id}>
                          <td><strong>{req.request_id}</strong></td>
                          <td><strong>{req.patient_name}</strong></td>
                          <td>Dr. {req.requested_by_doctor}</td>
                          <td>{req.preferred_ward || "General Ward"}</td>
                          <td>
                            <span className={`priority-tag ${req.priority === "Normal" ? "normal" : "urgent"}`}>
                              {req.priority}
                            </span>
                          </td>
                          <td>{req.reason || "—"}</td>
                          <td>
                            <span className={`status-tag ${req.status === "Approved" ? "completed" : req.status === "Pending" ? "pending" : "cancelled"}`}>
                              {req.status === "Approved" && req.assigned_bed_number
                                ? `Assigned: ${req.assigned_bed_number}`
                                : req.status}
                            </span>
                          </td>
                          <td>
                            {req.status === "Pending" ? (
                              <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                                <select
                                  value={selectedBedForRequest[req.request_id] || ""}
                                  onChange={(e) =>
                                    setSelectedBedForRequest((prev) => ({
                                      ...prev,
                                      [req.request_id]: e.target.value,
                                    }))
                                  }
                                  style={{ padding: "6px 8px", borderRadius: "6px", border: "1px solid var(--border-input)", background: "var(--bg-card)", color: "var(--text-primary)" }}
                                >
                                  <option value="">Select Free Bed...</option>
                                  {availableBeds.map((bed) => (
                                    <option key={bed.bed_number} value={bed.bed_number}>
                                      {bed.bed_number} — {bed.ward_name}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  className="action-btn start"
                                  disabled={availableBeds.length === 0}
                                  onClick={() => handleApproveBedRequest(req)}
                                >
                                  Approve &amp; Assign
                                </button>
                                <button
                                  type="button"
                                  className="action-btn"
                                  style={{ background: "var(--danger-bg)", color: "var(--danger-text)", border: "1px solid var(--danger-border)" }}
                                  onClick={() => handleRejectBedRequest(req.request_id)}
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>
                                {req.approved_by ? `By @${req.approved_by}` : "Processed"}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <h4 style={{ margin: "0 0 12px" }}>All Hospital Beds &amp; Wards</h4>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Bed #</th>
                      <th>Ward</th>
                      <th>Department</th>
                      <th>Status</th>
                      <th>Patient</th>
                      <th>Allocate / Release</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bedsList.map((b) => (
                      <tr key={b.bed_number}>
                        <td><strong>{b.bed_number}</strong></td>
                        <td>{b.ward_name}</td>
                        <td>{b.department}</td>
                        <td>
                          <span className={`status-tag ${b.status === "Available" ? "completed" : b.status === "Occupied" ? "pending" : "cancelled"}`}>
                            {b.status}
                          </span>
                        </td>
                        <td>{b.patient_name || "—"}</td>
                        <td>
                          {b.status === "Available" ? (
                            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                              <input
                                type="text"
                                placeholder="Patient name"
                                value={bedAssignPatient[b.bed_number] || ""}
                                onChange={(e) =>
                                  setBedAssignPatient((prev) => ({ ...prev, [b.bed_number]: e.target.value }))
                                }
                                style={{ padding: "6px 10px", borderRadius: "6px", border: "1px solid var(--border-input)", width: "140px", background: "var(--bg-card)", color: "var(--text-primary)" }}
                              />
                              <button
                                type="button"
                                className="action-btn start"
                                onClick={async () => {
                                  const pName = (bedAssignPatient[b.bed_number] || "").trim();
                                  if (!pName) return;
                                  try {
                                    const updated = await crmService.updateBed(b.bed_number, {
                                      status: "Occupied",
                                      patient_name: pName,
                                    });
                                    setBedsList((prev) => prev.map((x) => (x.bed_number === b.bed_number ? updated : x)));
                                    setBedAssignPatient((prev) => ({ ...prev, [b.bed_number]: "" }));
                                  } catch (err) {
                                    setBedActionError(getApiErrorMessage(err));
                                  }
                                }}
                              >
                                Assign
                              </button>
                            </div>
                          ) : b.status === "Occupied" ? (
                            <button
                              type="button"
                              className="action-btn complete"
                              onClick={async () => {
                                try {
                                  const updated = await crmService.updateBed(b.bed_number, {
                                    status: "Available",
                                    patient_name: "",
                                  });
                                  setBedsList((prev) => prev.map((x) => (x.bed_number === b.bed_number ? updated : x)));
                                } catch (err) {
                                  setBedActionError(getApiErrorMessage(err));
                                }
                              }}
                            >
                              Discharge / Free
                            </button>
                          ) : (
                            <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>Maintenance</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            );
          })()}

          {/* Tab: Pharmacy / Medicine Inventory (Editable by Receptionist & Admin) */}
          {activeTab === "pharmacy" && (() => {
            const filteredMeds = medicinesList.filter((m) => {
              const q = medSearchQuery.trim().toLowerCase();
              if (!q) return true;
              return (
                m.name.toLowerCase().includes(q) ||
                (m.category || "").toLowerCase().includes(q) ||
                (m.supplier || "").toLowerCase().includes(q)
              );
            });
            return (
              <section className="dashboard-section">
                <div className="section-header">
                  <div>
                    <h3>Pharmacy &amp; Medicine Inventory</h3>
                    <div className="tab-account-badge">
                      💊 Low Stock (&lt; 15 units): <strong>{medicinesList.filter((m) => m.stock_qty < 15).length}</strong>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <input
                      type="search"
                      className="table-search-input"
                      placeholder="Search medicine, category..."
                      value={medSearchQuery}
                      onChange={(e) => setMedSearchQuery(e.target.value)}
                    />
                    <button type="button" className="action-btn complete" onClick={fetchOPDTokens}>
                      ↻ Refresh
                    </button>
                  </div>
                </div>

                {medMsg && (
                  <div className="alert-banner success-alert" role="status" aria-live="polite">
                    ✅ {medMsg}
                  </div>
                )}
                {medError && (
                  <div className="alert-banner" role="alert" style={{ background: "var(--danger-bg)", color: "var(--danger-text)", border: "1px solid var(--danger-border)", marginBottom: "14px", padding: "12px 16px", borderRadius: "8px" }}>
                    ⚠️ {medError}
                  </div>
                )}

                <form
                  className="prescription-form"
                  style={{ marginBottom: "24px", maxWidth: "920px" }}
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setMedError("");
                    setMedMsg("");
                    if (!newMedName.trim()) {
                      setMedError("Please enter medicine name.");
                      return;
                    }
                    try {
                      const created = await crmService.createMedicine({
                        name: newMedName.trim(),
                        category: newMedCat.trim() || "General",
                        stock_qty: Math.max(0, parseInt(newMedQty, 10) || 0),
                        unit_price: Math.max(0, parseFloat(newMedPrice) || 0),
                        expiry_date: newMedExpiry,
                        supplier: newMedSupplier.trim(),
                      });
                      setMedicinesList((prev) => [...prev, created]);
                      setNewMedName("");
                      setMedMsg(`${created.name} added to pharmacy stock!`);
                      setTimeout(() => setMedMsg(""), 2500);
                    } catch (err) {
                      setMedError(getApiErrorMessage(err));
                    }
                  }}
                >
                  <div className="form-row">
                    <div className="form-group">
                      <label>Medicine Name</label>
                      <input type="text" placeholder="e.g. Ibuprofen 400mg" value={newMedName} onChange={(e) => setNewMedName(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label>Category</label>
                      <input type="text" value={newMedCat} onChange={(e) => setNewMedCat(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>Stock Qty</label>
                      <input type="number" min="0" value={newMedQty} onChange={(e) => setNewMedQty(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>Unit Price (₹)</label>
                      <input type="number" min="0" step="0.5" value={newMedPrice} onChange={(e) => setNewMedPrice(e.target.value)} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Expiry Date</label>
                      <input type="date" value={newMedExpiry} onChange={(e) => setNewMedExpiry(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>Supplier</label>
                      <input type="text" value={newMedSupplier} onChange={(e) => setNewMedSupplier(e.target.value)} />
                    </div>
                  </div>
                  <button type="submit" className="submit-presc-btn" style={{ alignSelf: "flex-start" }}>
                    + Add Medicine
                  </button>
                </form>

                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Medicine</th>
                        <th>Category</th>
                        <th>Current Stock</th>
                        <th>Unit Price</th>
                        <th>Expiry</th>
                        <th>Supplier</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMeds.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="empty-state">No medicines found.</td>
                        </tr>
                      ) : (
                        filteredMeds.map((m) => (
                          <tr key={m.ID || m.name}>
                            <td><strong>{m.name}</strong></td>
                            <td>{m.category}</td>
                            <td>
                              <span className={`status-tag ${m.stock_qty <= 0 ? "cancelled" : m.stock_qty < 15 ? "pending" : "completed"}`}>
                                {m.stock_qty} units {m.stock_qty <= 0 ? "(Out)" : m.stock_qty < 15 ? "(Low)" : ""}
                              </span>
                            </td>
                            <td><strong>₹{m.unit_price}</strong></td>
                            <td>{m.expiry_date}</td>
                            <td>{m.supplier}</td>
                            <td>
                              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                <button
                                  type="button"
                                  className="action-btn complete"
                                  onClick={() => {
                                    setEditingMedicine(m);
                                    setEditMedName(m.name);
                                    setEditMedCat(m.category);
                                    setEditMedQty(String(m.stock_qty));
                                    setEditMedPrice(String(m.unit_price));
                                    setEditMedExpiry(m.expiry_date);
                                    setEditMedSupplier(m.supplier);
                                  }}
                                >
                                  ✏️ Edit
                                </button>
                                <button
                                  type="button"
                                  className="action-btn start"
                                  onClick={async () => {
                                    if (!m.ID) return;
                                    setMedError("");
                                    try {
                                      const updated = await crmService.updateMedicineStock(m.ID, m.stock_qty + 25);
                                      setMedicinesList((prev) => prev.map((x) => (x.ID === m.ID ? updated : x)));
                                      setMedMsg(`${m.name} restocked (+25 units).`);
                                      setTimeout(() => setMedMsg(""), 2000);
                                    } catch (err) {
                                      setMedError(getApiErrorMessage(err));
                                    }
                                  }}
                                >
                                  +25 Restock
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
            );
          })()}

          {/* Tab 3: Doctor Duty Roster */}
          {activeTab === "doctors" && (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>Doctor Duty Status</h3>
                  <div className="tab-account-badge">
                    👨‍⚕️ Desk Operator: <strong>@{effectiveUsername || "reception"}</strong>
                  </div>
                </div>
              </div>

              {isLoadingDoctors ? (
                <div className="empty-state">Loading Doctor Duty Status from Database...</div>
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Doc ID</th>
                        <th>Doctor Name</th>
                        <th>Speciality</th>
                        <th>Fee</th>
                        <th>Abilities</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {doctorsList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="empty-state">
                            No doctors found in Database.
                          </td>
                        </tr>
                      ) : (
                        doctorsList.map((doc) => (
                          <tr key={doc.id}>
                            <td><strong>#DOC-{doc.id}</strong></td>
                            <td><strong>{doc.doctor_name}</strong></td>
                            <td>
                              <span className="pill-tag role-doctor">
                                {doc.doctor_type}
                              </span>
                            </td>
                            <td>₹{doc.consultation_fee}</td>
                            <td>{doc.doctor_abilities}</td>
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
                                  setActiveTab("newWalkIn");
                                }}
                              >
                                Assign Token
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
          )}
        </main>
      </div>

      {/* Edit Medicine Modal (Receptionist) */}
      {editingMedicine && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !isSavingMedEdit && setEditingMedicine(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-color)",
              borderRadius: "14px",
              padding: "24px",
              width: "100%",
              maxWidth: "520px",
              boxShadow: "0 20px 45px rgba(15, 23, 42, 0.22)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h3 style={{ margin: 0 }}>✏️ Edit Medicine ({editingMedicine.name})</h3>
              <button
                type="button"
                onClick={() => setEditingMedicine(null)}
                disabled={isSavingMedEdit}
                style={{ background: "transparent", border: "none", fontSize: "18px", cursor: "pointer", color: "var(--text-muted)" }}
              >
                ✕
              </button>
            </div>
            <form
              className="prescription-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!editingMedicine.ID || !editMedName.trim()) return;
                setIsSavingMedEdit(true);
                setMedError("");
                try {
                  const updated = await crmService.updateMedicine(editingMedicine.ID, {
                    name: editMedName.trim(),
                    category: editMedCat.trim(),
                    stock_qty: Math.max(0, parseInt(editMedQty, 10) || 0),
                    unit_price: Math.max(0, parseFloat(editMedPrice) || 0),
                    expiry_date: editMedExpiry,
                    supplier: editMedSupplier.trim(),
                  });
                  setMedicinesList((prev) =>
                    prev.map((x) => (x.ID === editingMedicine.ID ? updated : x))
                  );
                  setMedMsg(`${updated.name} updated!`);
                  setTimeout(() => setMedMsg(""), 2500);
                  setEditingMedicine(null);
                } catch (err) {
                  setMedError(getApiErrorMessage(err));
                } finally {
                  setIsSavingMedEdit(false);
                }
              }}
            >
              <div className="form-group">
                <label>Medicine Name</label>
                <input type="text" value={editMedName} onChange={(e) => setEditMedName(e.target.value)} required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Category</label>
                  <input type="text" value={editMedCat} onChange={(e) => setEditMedCat(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Stock Qty</label>
                  <input type="number" min="0" value={editMedQty} onChange={(e) => setEditMedQty(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Unit Price (₹)</label>
                  <input type="number" min="0" step="0.5" value={editMedPrice} onChange={(e) => setEditMedPrice(e.target.value)} required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Expiry Date</label>
                  <input type="date" value={editMedExpiry} onChange={(e) => setEditMedExpiry(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Supplier</label>
                  <input type="text" value={editMedSupplier} onChange={(e) => setEditMedSupplier(e.target.value)} />
                </div>
              </div>
              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button type="button" className="action-btn" onClick={() => setEditingMedicine(null)} disabled={isSavingMedEdit}>
                  Cancel
                </button>
                <button type="submit" className="submit-presc-btn" disabled={isSavingMedEdit}>
                  {isSavingMedEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReceptionistDashboard;
