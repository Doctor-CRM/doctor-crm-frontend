import React, { useState } from "react";
import { getApiErrorMessage } from "@/core/api/httpClient";
import { crmService, type BedRequestRecord } from "@/features/crm/services/crmService";

interface BedRequestModalProps {
  patient: { name: string; username?: string };
  requestedByDoctor: string;
  onClose: () => void;
  onSubmitted: (created: BedRequestRecord) => void;
}

export const BedRequestModal: React.FC<BedRequestModalProps> = ({
  patient,
  requestedByDoctor,
  onClose,
  onSubmitted,
}) => {
  const [ward, setWard] = useState("General Ward A");
  const [priority, setPriority] = useState<"Normal" | "Urgent" | "Critical">("Normal");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const created = await crmService.createBedRequest({
        patient_name: patient.name,
        patient_username: patient.username,
        requested_by_doctor: requestedByDoctor,
        preferred_ward: ward,
        priority,
        reason: reason.trim(),
      });
      onSubmitted(created);
      onClose();
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bed-req-modal-title"
      onKeyDown={(e) => {
        if (e.key === "Escape" && !isSubmitting) onClose();
      }}
      onClick={() => !isSubmitting && onClose()}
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
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "14px",
          }}
        >
          <h3 id="bed-req-modal-title" style={{ margin: 0 }}>🛏️ Request Bed Allocation</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close bed request modal"
            style={{
              background: "transparent",
              border: "none",
              fontSize: "18px",
              cursor: "pointer",
              color: "var(--text-muted)",
            }}
          >
            ✕
          </button>
        </div>

        <p style={{ marginTop: 0, fontSize: "13.5px", color: "var(--text-muted)" }}>
          Request a bed for <strong>{patient.name}</strong>. Reception will approve and assign an
          available bed.
        </p>

        {errorMsg && (
          <div
            role="alert"
            style={{
              background: "var(--danger-bg)",
              color: "var(--danger-text)",
              border: "1px solid var(--danger-border)",
              padding: "10px 12px",
              borderRadius: "8px",
              marginBottom: "12px",
              fontSize: "13px",
            }}
          >
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="prescription-form">
          <div className="form-group">
            <label htmlFor="bed-req-ward">Preferred Ward / Department</label>
            <select
              id="bed-req-ward"
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              disabled={isSubmitting}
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
              value={priority}
              onChange={(e) => setPriority(e.target.value as "Normal" | "Urgent" | "Critical")}
              disabled={isSubmitting}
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
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "6px" }}>
            <button
              type="button"
              className="action-btn"
              style={{
                background: "var(--bg-subtle)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-input)",
              }}
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button type="submit" className="submit-presc-btn" disabled={isSubmitting}>
              {isSubmitting ? "Sending..." : "Send Bed Request to Reception"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
