import React, { useState } from "react";
import { adminService } from "@/features/admin/services/adminService";
import type { RoleUser } from "@/shared/types/admin";

interface ChangeUsernameModalProps {
  initialOldUsername: string;
  initialTargetName: string;
  allKnownUsers: RoleUser[];
  onClose: () => void;
  onSuccess: (oldUsername: string, newUsername: string, message: string) => void;
  onError: (err: unknown, fallbackMessage?: string) => void;
}

export const ChangeUsernameModal: React.FC<ChangeUsernameModalProps> = ({
  initialOldUsername,
  initialTargetName,
  allKnownUsers,
  onClose,
  onSuccess,
  onError,
}) => {
  const [oldUsername, setOldUsername] = useState(initialOldUsername);
  const [newUsername, setNewUsername] = useState("");
  const [targetName, setTargetName] = useState(initialTargetName);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const oldU = oldUsername.trim();
    const newU = newUsername.trim();

    if (!oldU || !newU) {
      onError(null, "Both current and new username are required.");
      return;
    }
    if (oldU === newU) {
      onError(null, "New username must be different from current username.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await adminService.changeUsername({
        username: oldU,
        new_username: newU,
      });
      const msg =
        res?.message || `Username for "${oldU}" successfully changed to "${newU}"!`;
      onSuccess(oldU, newU, msg);
      onClose();
    } catch (error) {
      onError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => !isSubmitting && onClose()}>
      <div
        className="modal-container"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "480px" }}
      >
        <div className="modal-header">
          <h3>✏️ Change Username</h3>
          <button className="close-modal-btn" onClick={onClose} disabled={isSubmitting}>
            ✕
          </button>
        </div>

        <p style={{ fontSize: "14px", color: "#64748b", marginTop: 0, marginBottom: "16px" }}>
          Update account username{" "}
          {targetName ? (
            <>
              for <strong>{targetName}</strong>.
            </>
          ) : (
            "for target account."
          )}
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: "14px" }}>
            <label
              style={{ display: "block", marginBottom: "6px", fontWeight: 600, fontSize: "13px" }}
            >
              Target User (Current Username)
            </label>
            {allKnownUsers.length > 0 && (
              <select
                value={oldUsername}
                onChange={(e) => {
                  setOldUsername(e.target.value);
                  const found = allKnownUsers.find((u) => u.username === e.target.value);
                  if (found?.name) setTargetName(found.name);
                }}
                style={{
                  width: "100%",
                  padding: "9px 10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  marginBottom: "8px",
                  fontSize: "13px",
                }}
                disabled={isSubmitting}
              >
                <option value="">-- Choose User from List (Optional) --</option>
                {allKnownUsers.map((u) => (
                  <option key={String(u.id) + u.username} value={u.username}>
                    {u.name
                      ? `${u.name} (${u.username}) [${String(u.role).toUpperCase()}]`
                      : u.username}
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              placeholder="Enter current username (e.g. doctor123)"
              value={oldUsername}
              onChange={(e) => setOldUsername(e.target.value)}
              required
              disabled={isSubmitting}
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
              }}
            />
          </div>

          <div className="form-group" style={{ marginBottom: "18px" }}>
            <label
              style={{ display: "block", marginBottom: "6px", fontWeight: 600, fontSize: "13px" }}
            >
              New Username
            </label>
            <input
              type="text"
              placeholder="Enter new username (e.g. rahul_123)"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              required
              disabled={isSubmitting}
              autoFocus
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
              }}
            />
          </div>

          {oldUsername && newUsername && (
            <div
              className="username-preview-box"
              style={{ marginTop: 0, marginBottom: "16px", padding: "10px 14px", fontSize: "13px" }}
            >
              <span>Change:</span>
              <strong>{oldUsername}</strong>
              <span style={{ color: "#2563eb" }}>➔</span>
              <strong style={{ color: "#16a34a" }}>{newUsername}</strong>
            </div>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="btn-cancel"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button type="submit" className="submit-presc-btn" disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Save New Username 💾"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
