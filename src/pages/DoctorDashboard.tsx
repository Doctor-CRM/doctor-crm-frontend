import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { adminService } from "../service/adminService";
import {
  crmService,
  type BedRequestRecord,
  type MedicineSearchResult,
  type PatientCaseRecord,
  type PatientVitalRecord,
  type PrescriptionLineItem,
} from "../service/crmService";
import { getApiErrorMessage } from "../service/api";
import { getEffectiveUsername } from "../utils/roleUtils";
import "./DoctorDashboard.css";
import logoImg from "../assets/Hospital CRM Healthcare Logo (1).png";
import ThemeToggle from "../components/ThemeToggle";
import type { PatientProfile } from "../types/admin";

interface Appointment {
  id: string;
  patientUsername?: string;
  patientName: string;
  age: number;
  gender: string;
  time: string;
  reason: string;
  status: "Waiting" | "In Consultation" | "Completed";
  type: "Follow-up" | "New Checkup" | "Emergency";
}

interface PrescriptionRecord {
  id: string;
  patientName: string;
  medicine: string;
  dosage: string;
  notes: string;
  date: string;
}

export const DoctorDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const effectiveUsername = getEffectiveUsername(user);
  const [activeTab, setActiveTab] = useState<"appointments" | "prescription" | "vitals" | "patients" | "medicines" | "profile">("appointments");
  const [isAvailable, setIsAvailable] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Dynamic API Patients List
  const [patientsList, setPatientsList] = useState<PatientProfile[]>([]);
  const [isLoadingPatients, setIsLoadingPatients] = useState<boolean>(false);

  // Dynamic Appointments, Prescriptions, Vitals & Cases
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptionsList, setPrescriptionsList] = useState<PrescriptionRecord[]>([]);
  const [vitalsList, setVitalsList] = useState<PatientVitalRecord[]>([]);
  const [casesList, setCasesList] = useState<PatientCaseRecord[]>([]);
  const [bedRequests, setBedRequests] = useState<BedRequestRecord[]>([]);

  // Bed Request Modal State (Doctor -> Reception approval)
  const [bedModalPatient, setBedModalPatient] = useState<{ name: string; username?: string } | null>(null);
  const [bedWard, setBedWard] = useState("General Ward A");
  const [bedPriority, setBedPriority] = useState<"Normal" | "Urgent" | "Critical">("Normal");
  const [bedReason, setBedReason] = useState("");
  const [isSubmittingBedReq, setIsSubmittingBedReq] = useState(false);
  const [bedReqNotice, setBedReqNotice] = useState("");
  const [bedReqError, setBedReqError] = useState("");

  // Doctor Medicine Stock Search State (GET /api/v1/medicines/search?q=...)
  const [medSearchQuery, setMedSearchQuery] = useState("");
  const [medSearchResults, setMedSearchResults] = useState<MedicineSearchResult[]>([]);
  const [isSearchingMeds, setIsSearchingMeds] = useState(false);
  const [medSearchError, setMedSearchError] = useState("");

  // Vitals & Case Form State
  const [clinicalPatientUserId, setClinicalPatientUserId] = useState("");
  const [vitalBP, setVitalBP] = useState("");
  const [vitalHR, setVitalHR] = useState("");
  const [vitalTemp, setVitalTemp] = useState("");
  const [vitalSpo2, setVitalSpo2] = useState("");
  const [caseProblem, setCaseProblem] = useState("");
  const [caseTests, setCaseTests] = useState("");
  const [caseStatus, setCaseStatus] = useState<PatientCaseRecord["patient_status"]>("pending");
  const [clinicalMsg, setClinicalMsg] = useState("");

  // Doctor Profile & Consultation Fee State
  const [docName, setDocName] = useState(user?.name || effectiveUsername || "");
  const [docType, setDocType] = useState("general_physician");
  const [docExp, setDocExp] = useState("0");
  const [docFee, setDocFee] = useState("500");
  const [docAbilities, setDocAbilities] = useState("");
  const [docProfileMsg, setDocProfileMsg] = useState("");

  // Prescription Form State
  const [prescPatientUserId, setPrescPatientUserId] = useState("");
  const [prescPatient, setPrescPatient] = useState("");
  const [prescComplaints, setPrescComplaints] = useState("");
  const [prescDiagnosis, setPrescDiagnosis] = useState("");
  const [prescLabTests, setPrescLabTests] = useState("");
  const [prescFollowUp, setPrescFollowUp] = useState("");
  const [prescItems, setPrescItems] = useState<PrescriptionLineItem[]>([
    { medicine: "", dosage: "1 Tab", frequency: "Twice daily (BD)", duration: "5 Days", instructions: "After meals" },
  ]);
  const [prescNotes, setPrescNotes] = useState("");
  const [prescSuccessMsg, setPrescSuccessMsg] = useState("");
  const [prescErrorMsg, setPrescErrorMsg] = useState("");
  const [isSavingPresc, setIsSavingPresc] = useState(false);

  const fetchPatients = useCallback(async () => {
    setIsLoadingPatients(true);
    try {
      const data = await adminService.getPatientData();
      setPatientsList(data || []);
    } catch (err) {
      console.warn("Failed to fetch patients:", getApiErrorMessage(err));
    } finally {
      setIsLoadingPatients(false);
    }
  }, []);

  const userId = user?.id;
  const userName = user?.name;

  const fetchDoctorWorkspace = useCallback(async () => {
    try {
      const [aptData, rxData, vitalsData, casesData, bedReqData] = await Promise.all([
        crmService.getAppointments(userName ? { doctor_name: userName } : undefined),
        crmService.getPrescriptions(effectiveUsername ? { doctor_username: effectiveUsername } : undefined),
        crmService.getVitals(),
        crmService.getCases(),
        crmService.getBedRequests().catch(() => []),
      ]);

      setAppointments(
        aptData.map((a) => ({
          id: a.ref_id,
          patientUsername: a.patient_username,
          patientName: a.patient_name || a.patient_username || "Patient",
          age: 0,
          gender: "N/A",
          time: `${a.date} • ${a.time_slot}`,
          reason: a.reason || "OPD Consultation",
          status:
            a.status === "In Consultation" || a.status === "Completed"
              ? a.status
              : "Waiting",
          type: (a.type as Appointment["type"]) || "New Checkup",
        }))
      );

      setPrescriptionsList(
        rxData.map((rx) => ({
          id: rx.rx_id,
          patientName: rx.patient_name,
          medicine: rx.medicines,
          dosage: rx.dosage,
          notes: rx.notes || "Take after meals",
          date: rx.prescribed_date,
        }))
      );

      setVitalsList(vitalsData || []);
      setCasesList(casesData || []);
      setBedRequests(bedReqData || []);

      if (userId) {
        const myProf = await adminService.getDoctorData(userId).catch(() => []);
        if (myProf && myProf.length > 0) {
          const p = myProf[0];
          setDocName(p.doctor_name || userName || effectiveUsername || "");
          setDocType(p.doctor_type || "general_physician");
          setDocExp(String(p.experience_years ?? 0));
          setDocFee(String(p.consultation_fee ?? 500));
          setDocAbilities(p.doctor_abilities || "");
          setIsAvailable(p.availability_status !== "busy" && p.availability_status !== "unavailable");
        }
      }
    } catch (err) {
      console.warn("Failed to fetch doctor appointments/prescriptions:", getApiErrorMessage(err));
    }
  }, [userName, userId, effectiveUsername]);

  const getPatientBedRequest = (patientName: string): BedRequestRecord | undefined =>
    bedRequests.find(
      (r) =>
        r.patient_name.trim().toLowerCase() === patientName.trim().toLowerCase() &&
        r.status !== "Rejected"
    );

  const openBedRequestModal = (name: string, username?: string) => {
    setBedReqError("");
    setBedWard("General Ward A");
    setBedPriority("Normal");
    setBedReason("");
    setBedModalPatient({ name, username });
  };

  const handleSubmitBedRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bedModalPatient) return;
    setBedReqError("");
    setIsSubmittingBedReq(true);
    try {
      const created = await crmService.createBedRequest({
        patient_name: bedModalPatient.name,
        patient_username: bedModalPatient.username,
        requested_by_doctor: docName.trim() || user?.name || effectiveUsername || "Doctor",
        preferred_ward: bedWard,
        priority: bedPriority,
        reason: bedReason.trim(),
      });
      setBedRequests((prev) => [created, ...prev]);
      setBedModalPatient(null);
      setBedReqNotice(
        `Bed allocation request ${created.request_id} sent to Reception for ${created.patient_name}!`
      );
      setTimeout(() => setBedReqNotice(""), 3200);
    } catch (err) {
      setBedReqError(getApiErrorMessage(err));
    } finally {
      setIsSubmittingBedReq(false);
    }
  };

  const handleSearchMedicines = useCallback(async (queryText: string) => {
    setIsSearchingMeds(true);
    setMedSearchError("");
    try {
      const results = await crmService.searchMedicines(queryText);
      setMedSearchResults(results || []);
    } catch (err) {
      setMedSearchError(getApiErrorMessage(err));
    } finally {
      setIsSearchingMeds(false);
    }
  }, []);

  const handleSaveMyDoctorProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !docName.trim()) return;
    try {
      await adminService.saveDoctorProfile({
        user_id: user.id,
        doctor_name: docName.trim(),
        doctor_type: docType,
        experience_years: parseInt(docExp, 10) || 0,
        consultation_fee: parseFloat(docFee) || 0,
        doctor_abilities: docAbilities.trim(),
        availability_status: isAvailable ? "available" : "busy",
      });
      setDocProfileMsg("Doctor profile & consultation fee saved!");
      setTimeout(() => setDocProfileMsg(""), 2500);
    } catch (err) {
      setDocProfileMsg(`Error: ${getApiErrorMessage(err)}`);
    }
  };

  const handleSaveVital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinicalPatientUserId || !vitalBP) return;
    const matchedPatient = patientsList.find((p) => String(p.user_id) === clinicalPatientUserId);
    try {
      const saved = await crmService.createVital({
        user_id: clinicalPatientUserId,
        patient_name: matchedPatient?.patient_name || "Patient",
        blood_pressure: vitalBP.trim(),
        heart_rate: parseInt(vitalHR, 10) || 72,
        body_temperature: parseFloat(vitalTemp) || 98.6,
        spo2: parseInt(vitalSpo2, 10) || 98,
      });
      setVitalsList((prev) => [saved, ...prev]);
      setVitalBP("");
      setVitalHR("");
      setVitalTemp("");
      setVitalSpo2("");
      setClinicalMsg("Patient vitals recorded!");
      setTimeout(() => setClinicalMsg(""), 2000);
    } catch (err) {
      setClinicalMsg(`Error: ${getApiErrorMessage(err)}`);
    }
  };

  const handleSaveCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinicalPatientUserId || !caseProblem) return;
    const matchedPatient = patientsList.find((p) => String(p.user_id) === clinicalPatientUserId);
    try {
      const saved = await crmService.createCase({
        user_id: clinicalPatientUserId,
        patient_name: matchedPatient?.patient_name || "Patient",
        doctor_user_id: user?.id,
        doctor_name: user?.name || effectiveUsername || "Doctor",
        problem_details: caseProblem.trim(),
        test_details: caseTests.trim(),
        patient_status: caseStatus,
      });
      setCasesList((prev) => [saved, ...prev]);
      setCaseProblem("");
      setCaseTests("");
      setCaseStatus("pending");
      setClinicalMsg("Clinical case & lab order saved!");
      setTimeout(() => setClinicalMsg(""), 2000);
    } catch (err) {
      setClinicalMsg(`Error: ${getApiErrorMessage(err)}`);
    }
  };

  const handleCaseStatusChange = async (caseId: number, status: PatientCaseRecord["patient_status"]) => {
    setCasesList((prev) =>
      prev.map((c) => (c.ID === caseId ? { ...c, patient_status: status } : c))
    );
    try {
      await crmService.updateCaseStatus(caseId, status);
    } catch (err) {
      console.warn("Failed to update case status:", getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchPatients();
      void fetchDoctorWorkspace();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchPatients, fetchDoctorWorkspace]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleToggleAvailability = async () => {
    const nextAvailable = !isAvailable;
    setIsAvailable(nextAvailable);
    if (user?.id) {
      try {
        await adminService.saveDoctorProfile({
          user_id: user.id,
          doctor_name: user.name || effectiveUsername || "Doctor",
          experience_years: 0,
          doctor_type: "general_physician",
          consultation_fee: 0,
          doctor_abilities: "",
          availability_status: nextAvailable ? "available" : "busy",
        });
      } catch (err) {
        console.warn("Failed to persist doctor availability:", getApiErrorMessage(err));
      }
    }
  };

  const handleStatusChange = async (id: string, newStatus: Appointment["status"]) => {
    setAppointments((prev) =>
      prev.map((apt) => (apt.id === id ? { ...apt, status: newStatus } : apt))
    );
    try {
      await crmService.updateAppointmentStatus(id, newStatus);
    } catch (err) {
      console.warn("Failed to update appointment status:", getApiErrorMessage(err));
    }
  };

  const handleSavePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrescErrorMsg("");
    setPrescSuccessMsg("");

    const cleanItems = prescItems
      .map((it) => ({ ...it, medicine: it.medicine.trim() }))
      .filter((it) => it.medicine.length > 0);
    if (!prescPatient.trim() || cleanItems.length === 0) {
      setPrescErrorMsg("Please enter patient name and at least one medicine.");
      return;
    }

    const matchedPatient =
      patientsList.find((p) => String(p.user_id) === prescPatientUserId) ||
      patientsList.find((p) => p.patient_name.toLowerCase() === prescPatient.trim().toLowerCase());
    const latestVital = matchedPatient
      ? vitalsList.find((v) => Number(v.user_id) === Number(matchedPatient.user_id))
      : undefined;
    const vitalsSummary = latestVital
      ? `BP ${latestVital.blood_pressure} | HR ${latestVital.heart_rate} bpm | Temp ${latestVital.body_temperature} F | SpO2 ${latestVital.spo2}%`
      : undefined;

    setIsSavingPresc(true);
    try {
      const saved = await crmService.createPrescription({
        patient_name: prescPatient.trim(),
        patient_age: matchedPatient?.age || undefined,
        patient_gender: matchedPatient?.gender !== "N/A" ? matchedPatient?.gender : undefined,
        doctor_username: effectiveUsername || undefined,
        doctor_name: docName.trim() || user?.name || effectiveUsername || "Doctor",
        doctor_speciality: docType || undefined,
        chief_complaints: prescComplaints.trim() || undefined,
        diagnosis: prescDiagnosis.trim() || undefined,
        lab_tests: prescLabTests.trim() || undefined,
        vitals_summary: vitalsSummary,
        items: cleanItems,
        notes: prescNotes.trim() || "Take prescribed medicines after meals.",
        follow_up_date: prescFollowUp || undefined,
      });

      const newPresc: PrescriptionRecord = {
        id: saved.rx_id,
        patientName: saved.patient_name,
        medicine: saved.medicines,
        dosage: saved.dosage,
        notes: saved.notes || "Take after meals",
        date: saved.prescribed_date,
      };

      setPrescriptionsList((prev) => [newPresc, ...prev]);
      setPrescSuccessMsg(`Prescription ${saved.rx_id} saved for ${saved.patient_name}!`);
      setPrescPatientUserId("");
      setPrescPatient("");
      setPrescComplaints("");
      setPrescDiagnosis("");
      setPrescLabTests("");
      setPrescFollowUp("");
      setPrescItems([
        { medicine: "", dosage: "1 Tab", frequency: "Twice daily (BD)", duration: "5 Days", instructions: "After meals" },
      ]);
      setPrescNotes("");

      setTimeout(() => {
        setPrescSuccessMsg("");
      }, 2500);
    } catch (err) {
      setPrescErrorMsg(getApiErrorMessage(err));
    } finally {
      setIsSavingPresc(false);
    }
  };

  const handlePrescriptionPdfAction = async (rxId: string, mode: "download" | "print") => {
    setPrescErrorMsg("");
    try {
      if (mode === "download") {
        await crmService.downloadPrescriptionPDF(rxId);
      } else {
        await crmService.printPrescriptionPDF(rxId);
      }
    } catch (err) {
      setPrescErrorMsg(getApiErrorMessage(err));
    }
  };

  const filteredAppointments = appointments.filter((apt) =>
    apt.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    apt.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="dashboard-layout doctor-theme">
      {/* Top Navbar */}
      <header className="dashboard-header">
        <div className="brand-section">
          <img src={logoImg} alt="Hospital CRM Logo" style={{ height: "38px", width: "auto", objectFit: "contain", borderRadius: "6px" }} />
          <div className="brand-badge doctor-badge">👨‍⚕️ Doctor Portal</div>
          <h2>Hospital CRM</h2>
        </div>

        <div className="user-profile-section">
          <div className="doctor-status-toggle">
            <span className={isAvailable ? "status-online" : "status-offline"}>
              {isAvailable ? "🟢 On Duty" : "🔴 Busy"}
            </span>
            <button
              onClick={handleToggleAvailability}
              className="toggle-btn"
            >
              Toggle Status
            </button>
          </div>

          <div className="logged-in-profile-badge">
            <div className="profile-badge-avatar doctor">
              {effectiveUsername ? effectiveUsername.charAt(0).toUpperCase() : "D"}
            </div>
            <div className="profile-badge-text">
              <span className="profile-badge-label">Logged In</span>
              <span className="profile-badge-username">@{effectiveUsername || "doctor"}</span>
            </div>
            <span className="profile-badge-role doctor">Doctor</span>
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
              📋 Patient Queue ({appointments.length})
            </button>
            <button
              className={`menu-item ${activeTab === "prescription" ? "active" : ""}`}
              onClick={() => setActiveTab("prescription")}
            >
              ✍️ Write Prescription ({prescriptionsList.length})
            </button>
            <button
              className={`menu-item ${activeTab === "vitals" ? "active" : ""}`}
              onClick={() => setActiveTab("vitals")}
            >
              🩺 Vitals &amp; Cases ({vitalsList.length + casesList.length})
            </button>
            <button
              className={`menu-item ${activeTab === "patients" ? "active" : ""}`}
              onClick={() => setActiveTab("patients")}
            >
              📁 Patient Directory ({patientsList.length})
            </button>
            <button
              className={`menu-item ${activeTab === "medicines" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("medicines");
                handleSearchMedicines(medSearchQuery);
              }}
            >
              💊 Medicine Stock
            </button>
            <button
              className={`menu-item ${activeTab === "profile" ? "active" : ""}`}
              onClick={() => setActiveTab("profile")}
            >
              ⚙️ Profile &amp; Fee
            </button>
          </nav>

          <div className="quick-stats-box">
            <h4>Today's OPD Summary</h4>
            <div className="stat-mini">
              <span>Total Queue:</span>
              <strong>{appointments.length}</strong>
            </div>
            <div className="stat-mini">
              <span>Waiting:</span>
              <strong>{appointments.filter((a) => a.status === "Waiting").length}</strong>
            </div>
            <div className="stat-mini">
              <span>Completed:</span>
              <strong>{appointments.filter((a) => a.status === "Completed").length}</strong>
            </div>
          </div>

          <div className="sidebar-user-footer">
            <div className="sidebar-user-avatar doctor">
              {effectiveUsername ? effectiveUsername.charAt(0).toUpperCase() : "D"}
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-label">Logged In Doctor</span>
              <span className="sidebar-user-username">@{effectiveUsername || "doctor"}</span>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main className="dashboard-main">
          <div className="crm-hero-banner">
            <div className="crm-hero-text">
              <span className="crm-hero-eyebrow">Clinical Workspace</span>
              <h1>Dr. @{effectiveUsername || "doctor"} — OPD Console</h1>
              <p>
                Manage your consultation queue, record patient vitals &amp; lab
                cases, and issue digital prescriptions.
              </p>
            </div>
            <div className="crm-hero-actions">
              <button
                type="button"
                className="crm-primary-cta"
                onClick={() => setActiveTab("prescription")}
              >
                + Write Prescription
              </button>
              <button
                type="button"
                className="crm-secondary-cta"
                onClick={() => setActiveTab("vitals")}
              >
                Record Vitals &amp; Cases
              </button>
            </div>
          </div>

          {/* Top Metrics Cards */}
          {bedReqNotice && (
            <div className="alert-banner success-alert" role="status" aria-live="polite">
              🛏️ {bedReqNotice}
            </div>
          )}
          <div className="stats-grid">
            <div className="stat-card blue">
              <div className="stat-icon">🧑‍🤝‍🧑</div>
              <div className="stat-content">
                <h3>{appointments.length}</h3>
                <p>Total OPD Patients</p>
              </div>
            </div>

            <div className="stat-card orange">
              <div className="stat-icon">⏳</div>
              <div className="stat-content">
                <h3>{appointments.filter((a) => a.status === "Waiting").length}</h3>
                <p>Patients Waiting</p>
              </div>
            </div>

            <div className="stat-card green">
              <div className="stat-icon">✅</div>
              <div className="stat-content">
                <h3>{appointments.filter((a) => a.status === "Completed").length}</h3>
                <p>Consultations Done</p>
              </div>
            </div>
          </div>

          {/* Tab 1: OPD Appointments Queue */}
          {activeTab === "appointments" && (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>OPD Patient Queue & Consultations</h3>
                  <div className="tab-account-badge">
                    👨‍⚕️ Doctor Session: <strong>@{effectiveUsername || "doctor"}</strong>
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="Search patient or Token ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="table-search-input"
                />
              </div>

              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Token / ID</th>
                      <th>Patient Name</th>
                      <th>Age / Gender</th>
                      <th>Time</th>
                      <th>Reason / Symptoms</th>
                      <th>Checkup Type</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAppointments.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="empty-state">
                          No OPD patients currently in queue.
                        </td>
                      </tr>
                    ) : (
                      filteredAppointments.map((apt) => (
                        <tr key={apt.id}>
                          <td><strong>{apt.id}</strong></td>
                          <td>{apt.patientName}</td>
                          <td>{apt.age} Yrs / {apt.gender}</td>
                          <td>{apt.time}</td>
                          <td>{apt.reason}</td>
                          <td>
                            <span className={`pill-tag ${apt.type === "New Checkup" ? "new-checkup" : "follow-up"}`}>
                              {apt.type}
                            </span>
                          </td>
                          <td>
                            <span className={`status-tag ${apt.status.toLowerCase().replace(" ", "-")}`}>
                              {apt.status}
                            </span>
                          </td>
                          <td>
                            <div className="action-buttons-group">
                              {apt.status !== "In Consultation" && apt.status !== "Completed" && (
                                <button
                                  className="action-btn start"
                                  onClick={() => handleStatusChange(apt.id, "In Consultation")}
                                >
                                  Call Patient
                                </button>
                              )}
                              {apt.status === "In Consultation" && (
                                <button
                                  className="action-btn complete"
                                  onClick={() => handleStatusChange(apt.id, "Completed")}
                                >
                                  Complete
                                </button>
                              )}
                              <button
                                className="action-btn presc"
                                onClick={() => {
                                  setPrescPatient(apt.patientName);
                                  setActiveTab("prescription");
                                }}
                              >
                                Prescribe
                              </button>
                              {(() => {
                                const bedReq = getPatientBedRequest(apt.patientName);
                                if (bedReq?.status === "Approved") {
                                  return (
                                    <span className="status-tag completed" style={{ fontSize: "12px" }}>
                                      🛏️ {bedReq.assigned_bed_number}
                                    </span>
                                  );
                                }
                                if (bedReq?.status === "Pending") {
                                  return (
                                    <span className="status-tag waiting" style={{ fontSize: "12px" }}>
                                      ⏳ Bed Req
                                    </span>
                                  );
                                }
                                return (
                                  <button
                                    type="button"
                                    className="action-btn"
                                    style={{ background: "#ede9fe", color: "#5b21b6", border: "1px solid #ddd6fe" }}
                                    onClick={() => openBedRequestModal(apt.patientName, apt.patientUsername)}
                                  >
                                    🛏️ Assign Bed
                                  </button>
                                );
                              })()}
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

          {/* Tab 2: Write Digital Prescription */}
          {activeTab === "prescription" && (
            <section className="dashboard-section form-section">
              <div>
                <h3>Create Digital Prescription</h3>
                <div className="tab-account-badge">
                  ✍️ Prescribing Physician: <strong>@{effectiveUsername || "doctor"}</strong>
                </div>
              </div>

              {prescSuccessMsg && (
                <div className="alert-banner success-alert" role="status" aria-live="polite">
                  ✅ {prescSuccessMsg}
                </div>
              )}

              {prescErrorMsg && (
                <div className="alert-banner" role="alert" style={{ background: "var(--danger-bg)", color: "var(--danger-text)", border: "1px solid var(--danger-border)", marginBottom: "14px", padding: "12px 16px", borderRadius: "8px" }}>
                  ⚠️ {prescErrorMsg}
                </div>
              )}

              <form onSubmit={handleSavePrescription} className="prescription-form" style={{ maxWidth: "920px" }}>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="presc-pat-select">Select Registered Patient (Optional)</label>
                    <select
                      id="presc-pat-select"
                      value={prescPatientUserId}
                      onChange={(e) => {
                        setPrescPatientUserId(e.target.value);
                        const matched = patientsList.find((p) => String(p.user_id) === e.target.value);
                        if (matched) setPrescPatient(matched.patient_name);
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
                    <label htmlFor="presc-pat-name">Patient Full Name</label>
                    <input
                      id="presc-pat-name"
                      type="text"
                      placeholder="e.g. Rohan Verma"
                      value={prescPatient}
                      onChange={(e) => setPrescPatient(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="presc-complaints">Chief Complaints / Symptoms</label>
                    <input
                      id="presc-complaints"
                      type="text"
                      placeholder="e.g. Fever since 2 days, dry cough, headache"
                      value={prescComplaints}
                      onChange={(e) => setPrescComplaints(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="presc-diagnosis">Provisional Diagnosis</label>
                    <input
                      id="presc-diagnosis"
                      type="text"
                      placeholder="e.g. Acute Viral Fever, Upper Respiratory Tract Infection"
                      value={prescDiagnosis}
                      onChange={(e) => setPrescDiagnosis(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="presc-labs">Investigations / Lab Tests Advised (Optional)</label>
                    <input
                      id="presc-labs"
                      type="text"
                      placeholder="e.g. CBC, Blood Sugar Fasting, Chest X-Ray"
                      value={prescLabTests}
                      onChange={(e) => setPrescLabTests(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="presc-followup">Follow-Up Date (Optional)</label>
                    <input
                      id="presc-followup"
                      type="date"
                      value={prescFollowUp}
                      onChange={(e) => setPrescFollowUp(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <div
                    style={{
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--border-color)",
                      borderRadius: "10px",
                      padding: "12px 14px",
                      marginBottom: "14px",
                    }}
                  >
                    <label htmlFor="rx-med-stock-search" style={{ marginBottom: "6px" }}>
                      🔍 Check Live Pharmacy Stock Before Prescribing
                    </label>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <input
                        id="rx-med-stock-search"
                        type="search"
                        placeholder="Search medicine name (e.g. Paracetamol, Amoxicillin)..."
                        value={medSearchQuery}
                        onChange={(e) => setMedSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSearchMedicines(medSearchQuery);
                          }
                        }}
                        style={{ flex: 1, minWidth: "220px" }}
                      />
                      <button
                        type="button"
                        className="action-btn start"
                        onClick={() => handleSearchMedicines(medSearchQuery)}
                        disabled={isSearchingMeds}
                      >
                        {isSearchingMeds ? "Checking..." : "Check Stock"}
                      </button>
                    </div>
                    {medSearchResults.length > 0 && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "10px" }}>
                        {medSearchResults.slice(0, 6).map((m) => (
                          <button
                            key={m.ID || m.name}
                            type="button"
                            className="action-btn"
                            style={{
                              background: m.stock_qty > 0 ? "var(--bg-card)" : "var(--danger-bg)",
                              color: m.stock_qty > 0 ? "var(--text-primary)" : "var(--danger-text)",
                              border: "1px solid var(--border-input)",
                            }}
                            onClick={() => {
                              setPrescItems((prev) => {
                                const emptyIdx = prev.findIndex((r) => !r.medicine.trim());
                                const nextRow: PrescriptionLineItem = {
                                  medicine: m.name,
                                  dosage: "1 Tab",
                                  frequency: "Twice daily (BD)",
                                  duration: "5 Days",
                                  instructions: "After meals",
                                };
                                if (emptyIdx >= 0) {
                                  return prev.map((r, i) => (i === emptyIdx ? nextRow : r));
                                }
                                return [...prev, nextRow];
                              });
                            }}
                          >
                            + {m.name} — <strong>{m.stock_qty} units</strong> ({m.stock_status})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <label style={{ margin: 0 }}>Rx Prescribed Medicines</label>
                    <button
                      type="button"
                      className="action-btn start"
                      onClick={() =>
                        setPrescItems((prev) => [
                          ...prev,
                          { medicine: "", dosage: "1 Tab", frequency: "Twice daily (BD)", duration: "5 Days", instructions: "After meals" },
                        ])
                      }
                    >
                      + Add Medicine
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {prescItems.map((item, idx) => (
                      <div key={idx} className="rx-item-row">
                        <input
                          type="text"
                          placeholder="Medicine (e.g. Paracetamol 650mg)"
                          value={item.medicine}
                          onChange={(e) =>
                            setPrescItems((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, medicine: e.target.value } : row))
                            )
                          }
                          required={idx === 0}
                        />
                        <input
                          type="text"
                          placeholder="Dosage (1 Tab)"
                          value={item.dosage}
                          onChange={(e) =>
                            setPrescItems((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, dosage: e.target.value } : row))
                            )
                          }
                        />
                        <select
                          value={item.frequency}
                          onChange={(e) =>
                            setPrescItems((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, frequency: e.target.value } : row))
                            )
                          }
                        >
                          <option value="Once daily (OD)">Once daily (OD)</option>
                          <option value="Twice daily (BD)">Twice daily (BD)</option>
                          <option value="Thrice daily (TDS)">Thrice daily (TDS)</option>
                          <option value="At bedtime (HS)">At bedtime (HS)</option>
                          <option value="SOS (As needed)">SOS (As needed)</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Duration (5 Days)"
                          value={item.duration}
                          onChange={(e) =>
                            setPrescItems((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, duration: e.target.value } : row))
                            )
                          }
                        />
                        <input
                          type="text"
                          placeholder="Instructions"
                          value={item.instructions}
                          onChange={(e) =>
                            setPrescItems((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, instructions: e.target.value } : row))
                            )
                          }
                        />
                        {prescItems.length > 1 && (
                          <button
                            type="button"
                            className="action-btn"
                            style={{ background: "var(--danger-bg)", color: "var(--danger-text)", border: "1px solid var(--danger-border)" }}
                            onClick={() => setPrescItems((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="presc-notes">Clinical Notes / Advice</label>
                  <textarea
                    id="presc-notes"
                    rows={3}
                    placeholder="e.g. Drink plenty of warm water. Rest for 3 days. Avoid cold beverages."
                    value={prescNotes}
                    onChange={(e) => setPrescNotes(e.target.value)}
                  />
                </div>

                <button type="submit" className="submit-presc-btn" style={{ alignSelf: "flex-start" }} disabled={isSavingPresc}>
                  {isSavingPresc ? "Saving Prescription..." : "Issue Hospital Prescription"}
                </button>
              </form>

              {prescriptionsList.length > 0 && (
                <div style={{ marginTop: "30px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                    <h4 style={{ margin: 0 }}>Issued Prescriptions History ({prescriptionsList.length})</h4>
                  </div>
                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Rx ID</th>
                          <th>Patient Name</th>
                          <th>Medicines</th>
                          <th>Dosage</th>
                          <th>Date</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {prescriptionsList.map((rx) => (
                          <tr key={rx.id}>
                            <td><strong>{rx.id}</strong></td>
                            <td>{rx.patientName}</td>
                            <td>{rx.medicine}</td>
                            <td>{rx.dosage}</td>
                            <td>{rx.date}</td>
                            <td>
                              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                <button
                                  type="button"
                                  className="action-btn start"
                                  onClick={() => handlePrescriptionPdfAction(rx.id, "download")}
                                >
                                  ⬇ PDF
                                </button>
                                <button
                                  type="button"
                                  className="action-btn complete"
                                  onClick={() => handlePrescriptionPdfAction(rx.id, "print")}
                                >
                                  🖨️ Print A4
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Tab: Vitals & Clinical Cases */}
          {activeTab === "vitals" && (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>Patient Vitals &amp; Clinical Cases</h3>
                  <div className="tab-account-badge">
                    🩺 Clinical Triage &amp; Lab Orders by: <strong>@{effectiveUsername || "doctor"}</strong>
                  </div>
                </div>
              </div>

              {clinicalMsg && (
                <div className="alert-banner success-alert" role="status" aria-live="polite">
                  ✅ {clinicalMsg}
                </div>
              )}

              <div className="form-group" style={{ maxWidth: "420px", marginBottom: "20px" }}>
                <label htmlFor="clinical-patient-select">Select Patient</label>
                <select
                  id="clinical-patient-select"
                  value={clinicalPatientUserId}
                  onChange={(e) => setClinicalPatientUserId(e.target.value)}
                >
                  <option value="" disabled>Choose patient from database</option>
                  {patientsList.map((p) => (
                    <option key={p.id} value={String(p.user_id)}>
                      {p.patient_name} (ID: #{p.user_id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="clinical-two-col">
                <form onSubmit={handleSaveVital} className="prescription-form clinical-card-form">
                  <h4 style={{ margin: "0 0 6px" }}>Record Patient Vitals</h4>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="vital-bp">Blood Pressure</label>
                      <input
                        id="vital-bp"
                        type="text"
                        placeholder="120/80"
                        value={vitalBP}
                        onChange={(e) => setVitalBP(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="vital-hr">Heart Rate (bpm)</label>
                      <input
                        id="vital-hr"
                        type="number"
                        placeholder="72"
                        value={vitalHR}
                        onChange={(e) => setVitalHR(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="vital-temp">Temp (°F)</label>
                      <input
                        id="vital-temp"
                        type="number"
                        step="0.1"
                        placeholder="98.6"
                        value={vitalTemp}
                        onChange={(e) => setVitalTemp(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="vital-spo2">SpO2 (%)</label>
                      <input
                        id="vital-spo2"
                        type="number"
                        placeholder="98"
                        value={vitalSpo2}
                        onChange={(e) => setVitalSpo2(e.target.value)}
                      />
                    </div>
                  </div>
                  <button type="submit" className="submit-presc-btn" disabled={!clinicalPatientUserId}>
                    Save Vitals
                  </button>
                </form>

                <form onSubmit={handleSaveCase} className="prescription-form clinical-card-form">
                  <h4 style={{ margin: "0 0 6px" }}>Create Clinical Case / Lab Order</h4>
                  <div className="form-group">
                    <label htmlFor="case-problem">Problem / Diagnosis</label>
                    <input
                      id="case-problem"
                      type="text"
                      placeholder="e.g. Persistent fever & cough"
                      value={caseProblem}
                      onChange={(e) => setCaseProblem(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="case-tests">Lab Tests Ordered</label>
                      <input
                        id="case-tests"
                        type="text"
                        placeholder="e.g. CBC, Chest X-Ray"
                        value={caseTests}
                        onChange={(e) => setCaseTests(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="case-status">Condition Status</label>
                      <select
                        id="case-status"
                        value={caseStatus}
                        onChange={(e) => setCaseStatus(e.target.value as PatientCaseRecord["patient_status"])}
                      >
                        <option value="pending">Pending</option>
                        <option value="under_observation">Under Observation</option>
                        <option value="in_treatment">In Treatment</option>
                        <option value="recovered">Recovered</option>
                        <option value="critical">Critical</option>
                      </select>
                    </div>
                  </div>
                  <button type="submit" className="submit-presc-btn" disabled={!clinicalPatientUserId}>
                    Save Clinical Case
                  </button>
                </form>
              </div>

              {casesList.length > 0 && (
                <div style={{ marginTop: "28px" }}>
                  <h4>Active Clinical Cases ({casesList.length})</h4>
                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Patient</th>
                          <th>Diagnosis / Problem</th>
                          <th>Lab Tests</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {casesList.map((c, idx) => (
                          <tr key={c.ID || idx}>
                            <td><strong>{c.patient?.patient_name || `Patient #${c.patient_id}`}</strong></td>
                            <td>{c.problem_details}</td>
                            <td>{c.test_details || "—"}</td>
                            <td>
                              <select
                                value={c.patient_status}
                                onChange={(e) =>
                                  c.ID && handleCaseStatusChange(c.ID, e.target.value as PatientCaseRecord["patient_status"])
                                }
                                style={{ padding: "6px 10px", borderRadius: "6px", border: "1px solid var(--border-input)" }}
                              >
                                <option value="pending">Pending</option>
                                <option value="under_observation">Under Observation</option>
                                <option value="in_treatment">In Treatment</option>
                                <option value="recovered">Recovered</option>
                                <option value="critical">Critical</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Tab: Doctor Profile & Consultation Fee */}
          {activeTab === "profile" && (
            <section className="dashboard-section form-section">
              <div className="section-header">
                <div>
                  <h3>My Doctor Profile &amp; Consultation Fee</h3>
                  <div className="tab-account-badge">
                    ⚙️ Public Directory Settings for: <strong>@{effectiveUsername || "doctor"}</strong>
                  </div>
                </div>
              </div>

              {docProfileMsg && (
                <div className="alert-banner success-alert" role="status" aria-live="polite">
                  ✅ {docProfileMsg}
                </div>
              )}

              <form onSubmit={handleSaveMyDoctorProfile} className="prescription-form">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="doc-prof-name">Display Name</label>
                    <input id="doc-prof-name" type="text" value={docName} onChange={(e) => setDocName(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="doc-prof-type">Speciality</label>
                    <select id="doc-prof-type" value={docType} onChange={(e) => setDocType(e.target.value)}>
                      <option value="general_physician">General Physician</option>
                      <option value="cardiologist">Cardiologist</option>
                      <option value="dermatologist">Dermatologist</option>
                      <option value="neurologist">Neurologist</option>
                      <option value="pediatrician">Pediatrician</option>
                      <option value="orthopedic">Orthopedic</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="doc-prof-exp">Experience (Years)</label>
                    <input id="doc-prof-exp" type="number" min="0" value={docExp} onChange={(e) => setDocExp(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="doc-prof-fee">Consultation Fee (₹)</label>
                    <input id="doc-prof-fee" type="number" min="0" value={docFee} onChange={(e) => setDocFee(e.target.value)} required />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="doc-prof-abilities">Clinical Expertise &amp; Degrees</label>
                  <textarea
                    id="doc-prof-abilities"
                    rows={3}
                    placeholder="e.g. MBBS, MD — Echocardiography & Hypertension Management"
                    value={docAbilities}
                    onChange={(e) => setDocAbilities(e.target.value)}
                  />
                </div>

                <button type="submit" className="submit-presc-btn" style={{ alignSelf: "flex-start" }}>
                  Save Profile &amp; Fee
                </button>
              </form>
            </section>
          )}

          {/* Tab: Medicine Stock Search (GET /api/v1/medicines/search) */}
          {activeTab === "medicines" && (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>Pharmacy Medicine Stock Lookup</h3>
                  <div className="tab-account-badge">
                    💊 Search Medicine for Current Stock • Doctor: <strong>@{effectiveUsername || "doctor"}</strong>
                  </div>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSearchMedicines(medSearchQuery);
                  }}
                  style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}
                >
                  <input
                    type="search"
                    className="table-search-input"
                    placeholder="Search medicine name or category..."
                    value={medSearchQuery}
                    onChange={(e) => setMedSearchQuery(e.target.value)}
                  />
                  <button type="submit" className="action-btn start" disabled={isSearchingMeds}>
                    {isSearchingMeds ? "Searching..." : "🔍 Search Stock"}
                  </button>
                </form>
              </div>

              {medSearchError && (
                <div className="alert-banner" role="alert" style={{ background: "var(--danger-bg)", color: "var(--danger-text)", border: "1px solid var(--danger-border)", marginBottom: "14px", padding: "12px 16px", borderRadius: "8px" }}>
                  ⚠️ {medSearchError}
                </div>
              )}

              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Medicine Name</th>
                      <th>Category</th>
                      <th>Current Stock</th>
                      <th>Stock Status</th>
                      <th>Unit Price</th>
                      <th>Expiry Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isSearchingMeds ? (
                      <tr>
                        <td colSpan={7} className="empty-state">Checking pharmacy stock...</td>
                      </tr>
                    ) : medSearchResults.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="empty-state">
                          No matching medicines found. Try searching another name.
                        </td>
                      </tr>
                    ) : (
                      medSearchResults.map((m) => (
                        <tr key={m.ID || m.name}>
                          <td><strong>{m.name}</strong></td>
                          <td>{m.category}</td>
                          <td><strong>{m.stock_qty} units</strong></td>
                          <td>
                            <span className={`status-tag ${m.stock_qty <= 0 ? "cancelled" : m.stock_qty < 15 ? "pending" : "completed"}`}>
                              {m.stock_status}
                            </span>
                          </td>
                          <td>₹{m.unit_price}</td>
                          <td>{m.expiry_date || "—"}</td>
                          <td>
                            <button
                              type="button"
                              className="action-btn presc"
                              disabled={m.stock_qty <= 0}
                              onClick={() => {
                                setPrescItems((prev) => {
                                  const emptyIdx = prev.findIndex((r) => !r.medicine.trim());
                                  const nextRow: PrescriptionLineItem = {
                                    medicine: m.name,
                                    dosage: "1 Tab",
                                    frequency: "Twice daily (BD)",
                                    duration: "5 Days",
                                    instructions: "After meals",
                                  };
                                  if (emptyIdx >= 0) {
                                    return prev.map((r, i) => (i === emptyIdx ? nextRow : r));
                                  }
                                  return [...prev, nextRow];
                                });
                                setActiveTab("prescription");
                              }}
                            >
                              + Add to Rx
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Tab 3: Patient Directory */}
          {activeTab === "patients" && (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>Registered Patients Directory</h3>
                  <div className="tab-account-badge">
                    📁 Accessing Records as: <strong>@{effectiveUsername || "doctor"}</strong>
                  </div>
                </div>
              </div>

              {isLoadingPatients ? (
                <div className="empty-state">Loading Patient records from Database...</div>
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Patient ID</th>
                        <th>Patient Name</th>
                        <th>Age / Gender</th>
                        <th>Contact Number</th>
                        <th>Blood Group</th>
                        <th>Address</th>
                        <th>Bed Status / Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patientsList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="empty-state">
                            No patient records found in Database.
                          </td>
                        </tr>
                      ) : (
                        patientsList.map((p) => {
                          const bedReq = getPatientBedRequest(p.patient_name);
                          return (
                            <tr key={p.id}>
                              <td><strong>#PAT-{p.id}</strong></td>
                              <td><strong>{p.patient_name}</strong></td>
                              <td>{p.age} Yrs / {p.gender}</td>
                              <td><code>{p.contact_number}</code></td>
                              <td>
                                <span className="pill-tag role-patient">
                                  {p.blood_group}
                                </span>
                              </td>
                              <td>{p.address}</td>
                              <td>
                                {bedReq?.status === "Approved" ? (
                                  <span className="status-tag completed">
                                    🛏️ Bed {bedReq.assigned_bed_number}
                                  </span>
                                ) : bedReq?.status === "Pending" ? (
                                  <span className="status-tag waiting">
                                    ⏳ Requested ({bedReq.preferred_ward || "Ward"})
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    className="action-btn"
                                    style={{ background: "#ede9fe", color: "#5b21b6", border: "1px solid #ddd6fe" }}
                                    onClick={() => openBedRequestModal(p.patient_name)}
                                  >
                                    🛏️ Assign Bed
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      {/* Request Bed Allocation Modal (Doctor -> Reception Approval) */}
      {bedModalPatient && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bed-req-modal-title"
          onKeyDown={(e) => {
            if (e.key === "Escape" && !isSubmittingBedReq) setBedModalPatient(null);
          }}
          onClick={() => !isSubmittingBedReq && setBedModalPatient(null)}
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
              maxWidth: "460px",
              boxShadow: "0 20px 45px rgba(15, 23, 42, 0.22)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h3 id="bed-req-modal-title" style={{ margin: 0 }}>🛏️ Request Bed Allocation</h3>
              <button
                type="button"
                onClick={() => setBedModalPatient(null)}
                disabled={isSubmittingBedReq}
                style={{ background: "transparent", border: "none", fontSize: "18px", cursor: "pointer", color: "var(--text-muted)" }}
              >
                ✕
              </button>
            </div>

            <p style={{ marginTop: 0, fontSize: "13.5px", color: "var(--text-muted)" }}>
              Request a bed for <strong>{bedModalPatient.name}</strong>. Reception will approve and assign an available bed.
            </p>

            {bedReqError && (
              <div role="alert" style={{ background: "var(--danger-bg)", color: "var(--danger-text)", border: "1px solid var(--danger-border)", padding: "10px 12px", borderRadius: "8px", marginBottom: "12px", fontSize: "13px" }}>
                ⚠️ {bedReqError}
              </div>
            )}

            <form onSubmit={handleSubmitBedRequest} className="prescription-form">
              <div className="form-group">
                <label htmlFor="bed-req-ward">Preferred Ward / Department</label>
                <select
                  id="bed-req-ward"
                  value={bedWard}
                  onChange={(e) => setBedWard(e.target.value)}
                  disabled={isSubmittingBedReq}
                >
                  <option value="General Ward A">General Ward A (General Medicine)</option>
                  <option value="ICU Wing">ICU Wing (Critical Care)</option>
                  <option value="Cardiology Ward">Cardiology Ward (Cardiology)</option>
                  <option value="Pediatrics Ward">Pediatrics Ward (Pediatrics)</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="bed-req-priority">Admission Priority</label>
                <select
                  id="bed-req-priority"
                  value={bedPriority}
                  onChange={(e) => setBedPriority(e.target.value as "Normal" | "Urgent" | "Critical")}
                  disabled={isSubmittingBedReq}
                >
                  <option value="Normal">Normal Admission</option>
                  <option value="Urgent">Urgent</option>
                  <option value="Critical">Critical / Emergency</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="bed-req-reason">Clinical Reason / Notes</label>
                <textarea
                  id="bed-req-reason"
                  rows={3}
                  placeholder="e.g. Post-OPD observation, IV fluids & cardiac monitoring"
                  value={bedReason}
                  onChange={(e) => setBedReason(e.target.value)}
                  disabled={isSubmittingBedReq}
                />
              </div>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "6px" }}>
                <button
                  type="button"
                  className="action-btn"
                  style={{ background: "var(--bg-subtle)", color: "var(--text-primary)", border: "1px solid var(--border-input)" }}
                  onClick={() => setBedModalPatient(null)}
                  disabled={isSubmittingBedReq}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="submit-presc-btn"
                  disabled={isSubmittingBedReq}
                >
                  {isSubmittingBedReq ? "Sending..." : "Send Bed Request to Reception"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
