import React, { useState } from "react";
import { crmService } from "@/features/crm/services/crmService";

interface RescheduleAppointmentModalProps {
  appointmentId: string;
  initialDate: string;
  initialTime: string;
  minDate: string;
  onClose: () => void;
  onRescheduled: (id: string, date: string, timeSlot: string) => void;
}

export const RescheduleAppointmentModal: React.FC<RescheduleAppointmentModalProps> = ({
  appointmentId,
  initialDate,
  initialTime,
  minDate,
  onClose,
  onRescheduled,
}) => {
  const [date, setDate] = useState(initialDate);
  const [timeSlot, setTimeSlot] = useState(initialTime);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !timeSlot) return;
    setIsSaving(true);
    try {
      const updated = await crmService.updateAppointmentDetails(appointmentId, {
        date,
        time_slot: timeSlot,
      });
      onRescheduled(appointmentId, updated.date, updated.time_slot);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="upi-modal-backdrop" role="dialog" aria-modal="true">
      <div className="upi-modal-card">
        <div className="upi-modal-header">
          <h3>Reschedule Appointment ({appointmentId})</h3>
          <button type="button" className="upi-modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <form className="upi-modal-body prescription-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>New Date</label>
            <input
              type="date"
              min={minDate}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label>New Time Slot</label>
            <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} required>
              <option value="09:30 AM">09:30 AM - Morning Slot</option>
              <option value="11:00 AM">11:00 AM - Morning Slot</option>
              <option value="02:30 PM">02:30 PM - Afternoon Slot</option>
              <option value="04:30 PM">04:30 PM - Evening Slot</option>
            </select>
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
              {isSaving ? "Saving..." : "Confirm Reschedule"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
