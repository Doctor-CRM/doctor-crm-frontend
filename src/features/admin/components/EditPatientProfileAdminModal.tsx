import React, { useState } from "react";
import { adminService } from "@/features/admin/services/adminService";
import type { PatientProfile } from "@/shared/types/admin";

interface EditPatientProfileAdminModalProps {
  patient: PatientProfile;
  onClose: () => void;
  onSaved: (name: string) => void;
  onError: (err: unknown) => void;
}

export const EditPatientProfileAdminModal: React.FC<EditPatientProfileAdminModalProps> = ({
  patient,
  onClose,
  onSaved,
  onError,
}) => {
  const [name, setName] = useState(patient.patient_name);
  const [age, setAge] = useState(patient.age || 0);
  const [gender, setGender] = useState(patient.gender || "Male");
  const [bloodGroup, setBloodGroup] = useState(patient.blood_group || "O+");
  const [contact, setContact] = useState(patient.contact_number || "");
  const [address, setAddress] = useState(patient.address || "");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await adminService.savePatientProfile({
        user_id: Number(patient.user_id),
        patient_name: name.trim(),
        age: Number(age),
        gender,
        blood_group: bloodGroup,
        contact_number: contact,
        address,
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
          <h3>✏️ Edit Patient Profile Details (#PAT-{patient.id})</h3>
          <button className="close-modal-btn" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit} className="prescription-form">
          <div className="form-group">
            <label>Patient Full Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Age (Years)</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                required
              />
            </div>
            <div className="form-group">
              <label>Gender</label>
              <select value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label>Blood Group</label>
              <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Contact Number</label>
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Residential Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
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
