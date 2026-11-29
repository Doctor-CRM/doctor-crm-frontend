import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { adminService } from "../service/adminService";
import { getApiErrorMessage } from "../service/api";
import { getEffectiveUsername } from "../utils/roleUtils";
import "./PatientDashboard.css";
import logoImg from "../assets/Hospital CRM Healthcare Logo (1).png";
import type { DoctorProfile } from "../types/admin";

interface Appointment {
  id: string;
  doctorName: string;
  speciality: string;
  date: string;
  time: string;
  status: "Confirmed" | "Pending" | "Completed";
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
  const [activeTab, setActiveTab] = useState<"appointments" | "book" | "prescriptions" | "doctors">("appointments");

  // Dynamic API Doctors List
  const [doctorsList, setDoctorsList] = useState<DoctorProfile[]>([]);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState<boolean>(false);
  const [doctorsError, setDoctorsError] = useState<string | null>(null);

  // Dynamic Patient Appointments & Prescriptions (NO HARDCODED DUMMY DATA)
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions] = useState<Prescription[]>([]);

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

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleBookAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor || !appointmentDate || !appointmentTime) return;

    const matchedDoctor = doctorsList.find((doc) => doc.doctor_name === selectedDoctor);

    const newApt: Appointment = {
      id: `APT-${Math.floor(1000 + Math.random() * 9000)}`,
      doctorName: selectedDoctor,
      speciality: matchedDoctor?.doctor_type || "Specialist",
      date: appointmentDate,
      time: appointmentTime,
      status: "Confirmed",
      location: "Main OPD Wing",
    };

    setAppointments([newApt, ...appointments]);
    setBookingSuccess("Your appointment has been successfully booked!");

    setTimeout(() => {
      setBookingSuccess("");
      setSelectedDoctor("");
      setAppointmentDate("");
      setAppointmentTime("");
      setReason("");
      setActiveTab("appointments");
    }, 2000);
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
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="empty-state">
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
                            <span className={`status-tag ${apt.status.toLowerCase()}`}>
                              {apt.status}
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
                    <button type="submit" className="submit-presc-btn booking-submit-btn">
                      Confirm Booking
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
                    </tr>
                  </thead>
                  <tbody>
                    {prescriptions.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="empty-state">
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
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Tab 4: Available Hospital Doctors */}
          {activeTab === "doctors" && (
            <section className="dashboard-section">
              <div className="section-header">
                <div>
                  <h3>Hospital Doctors Directory</h3>
                  <div className="tab-account-badge">
                    👨‍⚕️ Consulting Directory as: <strong>@{effectiveUsername || "patient"}</strong>
                  </div>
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
                      {doctorsList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="empty-state">
                            No doctors registered in Database.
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
          )}
        </main>
      </div>
    </div>
  );
};

export default PatientDashboard;
