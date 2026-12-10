import React, { useState } from "react";
import { crmService } from "@/features/crm/services/crmService";

interface DoctorFeedbackModalProps {
  appointmentId: string;
  doctorName: string;
  patientUsername: string;
  patientName: string;
  onClose: () => void;
}

export const DoctorFeedbackModal: React.FC<DoctorFeedbackModalProps> = ({
  appointmentId,
  doctorName,
  patientUsername,
  patientName,
  onClose,
}) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await crmService.createFeedback({
        patient_username: patientUsername || undefined,
        patient_name: patientName,
        doctor_name: doctorName,
        appointment_ref: appointmentId,
        rating,
        comment: comment.trim(),
      });
      setSuccessMsg("Thank you! Your review has been submitted.");
      setTimeout(() => onClose(), 1200);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="upi-modal-backdrop" role="dialog" aria-modal="true">
      <div className="upi-modal-card">
        <div className="upi-modal-header">
          <h3>Rate {doctorName}</h3>
          <button type="button" className="upi-modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <form className="upi-modal-body prescription-form" onSubmit={handleSubmit}>
          {successMsg && <div className="alert-banner success-alert">✅ {successMsg}</div>}
          <div className="form-group">
            <label>Rating</label>
            <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              <option value={5}>★★★★★ (5 - Excellent)</option>
              <option value={4}>★★★★☆ (4 - Very Good)</option>
              <option value={3}>★★★☆☆ (3 - Good)</option>
              <option value={2}>★★☆☆☆ (2 - Fair)</option>
              <option value={1}>★☆☆☆☆ (1 - Poor)</option>
            </select>
          </div>
          <div className="form-group">
            <label>Your Experience / Comment</label>
            <textarea
              rows={3}
              placeholder="Share how your consultation went..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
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
            <button type="submit" className="submit-presc-btn" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit Review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
