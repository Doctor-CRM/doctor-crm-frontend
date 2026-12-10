import React from "react";
import { env } from "@/config/env";
import { QrCodeBox } from "@/shared/components/QrCodeBox";
import type { InvoiceRecord } from "@/features/crm/services/crmService";

export interface PaidReceipt {
  invoiceNo: string;
  bookingRef: string;
  patientName: string;
  doctorName: string;
  fee: number;
  date: string;
  time: string;
  reason: string;
}

interface OpdPaymentModalProps {
  paymentStep: "qr" | "success" | "cashPending";
  paymentMode: "UPI" | "Cash";
  patientDisplayName: string;
  activePayFee: number;
  payingAppointment: {
    id: string;
    doctorName: string;
    date: string;
    time: string;
    reason?: string;
  } | null;
  payingInvoice: InvoiceRecord | null;
  paidReceipt: PaidReceipt | null;
  isBooking: boolean;
  bookingError: string | null;
  onSelectMode: (mode: "UPI" | "Cash") => void;
  onConfirmUpi: () => void;
  onSelectCash: () => void;
  onDownloadBill: (receipt: PaidReceipt) => void;
  onClose: (goToTab?: "appointments" | "billing") => void;
}

export const OpdPaymentModal: React.FC<OpdPaymentModalProps> = ({
  paymentStep,
  paymentMode,
  patientDisplayName,
  activePayFee,
  payingAppointment,
  payingInvoice,
  paidReceipt,
  isBooking,
  bookingError,
  onSelectMode,
  onConfirmUpi,
  onSelectCash,
  onDownloadBill,
  onClose,
}) => (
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
          onClick={() => onClose(paymentStep === "success" ? "appointments" : undefined)}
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
              <strong>
                {payingAppointment?.reason || payingInvoice?.description || "General OPD Consultation"}
              </strong>
            </div>
            <div>
              <span>Doctor Name</span>
              <strong>
                {payingAppointment?.doctorName || payingInvoice?.doctor_name || "OPD Consultation"}
              </strong>
            </div>
            <div><span>Consultation Fee</span><strong className="upi-fee-highlight">₹{activePayFee}</strong></div>
          </div>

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
              onClick={() => onSelectMode("UPI")}
              style={{
                padding: "10px 12px",
                borderRadius: "8px",
                border:
                  paymentMode === "UPI"
                    ? "2px solid var(--primary-color, #2563eb)"
                    : "1px solid var(--border-color, #cbd5e1)",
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
              onClick={() => onSelectMode("Cash")}
              style={{
                padding: "10px 12px",
                borderRadius: "8px",
                border:
                  paymentMode === "Cash"
                    ? "2px solid #d97706"
                    : "1px solid var(--border-color, #cbd5e1)",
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
                value={`upi://pay?pa=${env.clinicUpiId}&pn=Hospital%20CRM&am=${activePayFee}&cu=INR&tn=${encodeURIComponent(`OPD ${payingAppointment?.doctorName || payingInvoice?.doctor_name || "Fee"}`)}`}
                size={176}
                alt="Hospital UPI Payment QR"
              />
              <div className="upi-id-pill">
                <span>Hospital UPI ID:</span> <strong>{env.clinicUpiId}</strong>
              </div>
              <p className="upi-doc-note">
                Instant confirmation &amp; Invoice PDF for{" "}
                <strong>{payingAppointment?.doctorName || payingInvoice?.doctor_name || "OPD"}</strong>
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
                After confirming Cash mode, pay at the Reception desk. Once the receptionist marks
                your bill as <strong>Paid</strong>, your appointment is confirmed and your{" "}
                <strong>A4 Invoice PDF</strong> will unlock on both portals.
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
              onClick={() => onClose()}
              disabled={isBooking}
              style={{ marginTop: 0 }}
            >
              Cancel
            </button>
            {paymentMode === "UPI" ? (
              <button
                type="button"
                className="submit-presc-btn"
                onClick={onConfirmUpi}
                disabled={isBooking}
              >
                {isBooking ? "Confirming..." : "I Have Paid (UPI) — Confirm"}
              </button>
            ) : (
              <button
                type="button"
                className="submit-presc-btn"
                onClick={onSelectCash}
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
            Invoice <strong>{payingInvoice?.invoice_no || "Pending"}</strong> • Mode:{" "}
            <strong>Cash</strong>
          </p>

          <div className="upi-summary-box">
            <div><span>Patient Name</span><strong>{patientDisplayName}</strong></div>
            <div>
              <span>Doctor Name</span>
              <strong>
                {payingAppointment?.doctorName || payingInvoice?.doctor_name || "OPD Consultation"}
              </strong>
            </div>
            <div><span>Amount Due at Reception</span><strong className="upi-fee-highlight">₹{activePayFee}</strong></div>
            <div><span>Status</span><strong>Pending Reception Confirmation</strong></div>
          </div>

          <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "14px", lineHeight: 1.5 }}>
            Please pay <strong>₹{activePayFee}</strong> in cash at Reception Desk. Once the
            receptionist marks it Paid, you can download your official Invoice PDF from{" "}
            <strong>My Appointments</strong> or <strong>Bills &amp; Invoices</strong>.
          </p>

          <div className="upi-modal-actions">
            <button
              type="button"
              className="submit-presc-btn"
              onClick={() => onClose("billing")}
            >
              View Bills &amp; Invoices
            </button>
            <button
              type="button"
              className="secondary-button"
              style={{ marginTop: 0 }}
              onClick={() => onClose()}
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
              Invoice <strong>{paidReceipt.invoiceNo}</strong> • Booking{" "}
              <strong>{paidReceipt.bookingRef}</strong>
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
                onClick={() => onDownloadBill(paidReceipt)}
              >
                ⬇ Download Invoice PDF
              </button>
              <button
                type="button"
                className="secondary-button"
                style={{ marginTop: 0 }}
                onClick={() => onClose("appointments")}
              >
                Done
              </button>
            </div>
          </div>
        )
      )}
    </div>
  </div>
);
