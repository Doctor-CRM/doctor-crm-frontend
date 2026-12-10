import React, { useState } from "react";
import { adminService } from "@/features/admin/services/adminService";
import type { DoctorProfile } from "@/shared/types/admin";

interface EditDoctorProfileModalProps {
  doctor: DoctorProfile;
  onClose: () => void;
  onSaved: (name: string) => void;
  onError: (err: unknown) => void;
}

export const EditDoctorProfileModal: React.FC<EditDoctorProfileModalProps> = ({
  doctor,
  onClose,
  onSaved,
  onError,
}) => {
  const [name, setName] = useState(doctor.doctor_name);
  const [gender, setGender] = useState(doctor.gender || "Male");
  const [contact, setContact] = useState(doctor.contact_number || "");
  const [doctorType, setDoctorType] = useState(doctor.doctor_type || "General Practitioner");
  const [experience, setExperience] = useState(doctor.experience_years || 0);
  const [fee, setFee] = useState(doctor.consultation_fee || 0);
  const [abilities, setAbilities] = useState(doctor.doctor_abilities || "");
  const [availability, setAvailability] = useState(doctor.availability_status || "available");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await adminService.saveDoctorProfile({
        user_id: Number(doctor.user_id),
        doctor_name: name.trim(),
        gender,
        contact_number: contact,
        doctor_type: doctorType,
        experience_years: Number(experience),
        consultation_fee: Number(fee),
        doctor_abilities: abilities,
        availability_status: availability,
      });
      onSaved(name.trim());
      onClose();
    } catch (err) {
      onError(err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-container">
        <div className="modal-header">
          <h3>✏️ Edit Doctor Profile Details (#DOC-{doctor.id})</h3>
          <button className="close-modal-btn" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit} className="prescription-form">
          <div className="form-group">
            <label>Doctor Full Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Gender</label>
              <select value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label>Contact Number</label>
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="e.g. +91 9876543210"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Specialty / Doctor Type</label>
              <input
                type="text"
                value={doctorType}
                onChange={(e) => setDoctorType(e.target.value)}
                placeholder="e.g. Cardiologist"
                required
              />
            </div>
            <div className="form-group">
              <label>Experience (Years)</label>
              <input
                type="number"
                value={experience}
                onChange={(e) => setExperience(Number(e.target.value))}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Consultation Fee (₹)</label>
              <input
                type="number"
                value={fee}
                onChange={(e) => setFee(Number(e.target.value))}
                required
              />
            </div>
            <div className="form-group">
              <label>Availability Status</label>
              <select value={availability} onChange={(e) => setAvailability(e.target.value)}>
                <option value="available">AVAILABLE (🟢)</option>
                <option value="unavailable">UNAVAILABLE (🔴)</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Abilities / Specialization Skills</label>
            <input type="text" value={abilities} onChange={(e) => setAbilities(e.target.value)} />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="submit-presc-btn" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Changes to DB 💾"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
