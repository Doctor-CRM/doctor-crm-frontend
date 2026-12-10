import React, { useState } from "react";
import { getApiErrorMessage } from "@/core/api/httpClient";
import { crmService, type MedicineRecord } from "@/features/crm/services/crmService";

interface EditMedicineModalProps {
  medicine: MedicineRecord;
  onClose: () => void;
  onSaved: (updated: MedicineRecord) => void;
  onError?: (message: string) => void;
  variant?: "admin" | "receptionist";
}

export const EditMedicineModal: React.FC<EditMedicineModalProps> = ({
  medicine,
  onClose,
  onSaved,
  onError,
  variant = "receptionist",
}) => {
  const [name, setName] = useState(medicine.name);
  const [category, setCategory] = useState(medicine.category);
  const [stockQty, setStockQty] = useState(String(medicine.stock_qty));
  const [unitPrice, setUnitPrice] = useState(String(medicine.unit_price));
  const [expiryDate, setExpiryDate] = useState(medicine.expiry_date);
  const [supplier, setSupplier] = useState(medicine.supplier);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicine.ID || !name.trim()) return;
    setIsSaving(true);
    try {
      const updated = await crmService.updateMedicine(medicine.ID, {
        name: name.trim(),
        category: category.trim(),
        stock_qty: Math.max(0, parseInt(stockQty, 10) || 0),
        unit_price: Math.max(0, parseFloat(unitPrice) || 0),
        expiry_date: expiryDate,
        supplier: supplier.trim(),
      });
      onSaved(updated);
      onClose();
    } catch (err) {
      onError?.(getApiErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  const isAdmin = variant === "admin";

  return (
    <div
      className={isAdmin ? "modal-backdrop" : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-medicine-modal-title"
      onClick={() => !isSaving && onClose()}
      style={
        isAdmin
          ? undefined
          : {
              position: "fixed",
              inset: 0,
              background: "rgba(15, 23, 42, 0.55)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
              zIndex: 1000,
            }
      }
    >
      <div
        className={isAdmin ? "modal-container" : undefined}
        onClick={(e) => e.stopPropagation()}
        style={
          isAdmin
            ? undefined
            : {
                background: "var(--bg-card)",
                border: "1px solid var(--border-color)",
                borderRadius: "14px",
                padding: "24px",
                width: "100%",
                maxWidth: "520px",
                boxShadow: "0 20px 45px rgba(15, 23, 42, 0.22)",
              }
        }
      >
        <div
          className={isAdmin ? "modal-header" : undefined}
          style={
            isAdmin
              ? undefined
              : {
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "14px",
                }
          }
        >
          <h3 id="edit-medicine-modal-title" style={isAdmin ? undefined : { margin: 0 }}>
            ✏️ Edit Medicine ({medicine.name})
          </h3>
          <button
            type="button"
            className={isAdmin ? "close-modal-btn" : undefined}
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close edit medicine modal"
            style={
              isAdmin
                ? undefined
                : {
                    background: "transparent",
                    border: "none",
                    fontSize: "18px",
                    cursor: "pointer",
                    color: "var(--text-muted)",
                  }
            }
          >
            ✕
          </button>
        </div>

        <form className="prescription-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Medicine Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSaving}
              required
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={isSaving}
              />
            </div>
            <div className="form-group">
              <label>Stock Qty</label>
              <input
                type="number"
                min="0"
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                disabled={isSaving}
                required
              />
            </div>
            <div className="form-group">
              <label>Unit Price (₹)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                disabled={isSaving}
                required
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Expiry Date</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                disabled={isSaving}
              />
            </div>
            <div className="form-group">
              <label>Supplier</label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                disabled={isSaving}
              />
            </div>
          </div>
          <div
            className={isAdmin ? "modal-actions" : undefined}
            style={
              isAdmin ? undefined : { display: "flex", gap: "10px", justifyContent: "flex-end" }
            }
          >
            <button
              type="button"
              className={isAdmin ? "btn-cancel" : "action-btn"}
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button type="submit" className="submit-presc-btn" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Medicine 💾"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
