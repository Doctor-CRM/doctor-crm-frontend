import React, { useState } from "react";
import { getApiErrorMessage } from "@/core/api/httpClient";
import { adminService } from "@/features/admin/services/adminService";
import type { PatientProfile } from "@/shared/types/admin";

interface EditPatientProfileModalProps {
  userId?: number | string;
  profile: PatientProfile | null;
  fallbackName: string;
  onClose: () => void;
  onSaved: (updated: PatientProfile | null) => void;
}

export const EditPatientProfileModal: React.FC<EditPatientProfileModalProps> = ({
  userId,
  profile,
  fallbackName,
  onClose,
  onSaved,
}) => {
  const [name, setName] = useState(profile?.patient_name || fallbackName);
  const [age, setAge] = useState(profile?.age ? String(profile.age) : "");
  const [gender, setGender] = useState(
    profile?.gender && profile.gender !== "N/A" ? profile.gender : "Male"
  );
  const [bloodGroup, setBloodGroup] = useState(
    profile?.blood_group && profile.blood_group !== "N/A" ? profile.blood_group : "O+"
  );
  const [contact, setContact] = useState(profile?.contact_number || "");
  const [address, setAddress] = useState(profile?.address || "");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !name.trim()) return;
    setIsSaving(true);
    try {
      const res = await adminService.savePatientProfile({
        user_id: userId,
        patient_name: name.trim(),
        age: parseInt(age, 10) || 0,
        gender,
        blood_group: bloodGroup,
        contact_number: contact.trim(),
        address: address.trim(),
      });
      onSaved(res?.data || null);
      onClose();
    } catch (err) {
      console.warn("Failed to save patient profile:", getApiErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="upi-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-prof-title">
      <div className="upi-modal-card">
        <div className="upi-modal-header">
          <h3 id="edit-prof-title">Update Patient Profile</h3>
          <button
            type="button"
            className="upi-modal-close"
            onClick={onClose}
            aria-label="Close edit profile modal"
          >
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="upi-modal-body prescription-form">
          <div className="form-group">
            <label htmlFor="prof-name">Full Name</label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="prof-age">Age</label>
              <input
                id="prof-age"
                type="number"
                min="0"
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="prof-gender">Gender</label>
              <select
                id="prof-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="prof-blood">Blood Group</label>
              <select
                id="prof-blood"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
              >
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
            <input
              id="prof-contact"
              type="text"
              placeholder="+91 9876543210"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="prof-address">Address</label>
            <textarea
              id="prof-address"
              rows={2}
              placeholder="House no, Street, City"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          <div className="upi-modal-actions">
            <button
              type="button"
              className="secondary-button"
              style={{ marginTop: 0 }}
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="submit-presc-btn" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
