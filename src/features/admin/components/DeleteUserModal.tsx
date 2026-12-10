import React from "react";
import type { AdminUser } from "@/shared/types/admin";

interface DeleteUserModalProps {
  user: AdminUser;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteUserModal: React.FC<DeleteUserModalProps> = ({
  user,
  isDeleting,
  onCancel,
  onConfirm,
}) => (
  <div
    className="modal-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="delete-user-modal-title"
    onKeyDown={(e) => {
      if (e.key === "Escape" && !isDeleting) onCancel();
    }}
    onClick={() => !isDeleting && onCancel()}
  >
    <div
      className="modal-container"
      onClick={(e) => e.stopPropagation()}
      style={{ maxWidth: "440px" }}
    >
      <div className="modal-header">
        <h3 id="delete-user-modal-title">Delete User Account</h3>
        <button className="close-modal-btn" onClick={onCancel} disabled={isDeleting}>
          ✕
        </button>
      </div>

      <p style={{ fontSize: "14px", color: "#475569", marginTop: 0, lineHeight: 1.6 }}>
        Are you sure you want to permanently delete <strong>{user.name}</strong> (
        <code>@{user.username}</code>, <strong>{user.role?.toUpperCase()}</strong>)? This action
        cannot be undone.
      </p>

      <div className="modal-actions">
        <button type="button" className="btn-cancel" onClick={onCancel} disabled={isDeleting}>
          Cancel
        </button>
        <button
          type="button"
          className="btn-delete-user"
          style={{
            background: "#dc2626",
            color: "#ffffff",
            borderColor: "#dc2626",
            padding: "10px 18px",
            fontSize: "14px",
          }}
          onClick={onConfirm}
          disabled={isDeleting}
        >
          {isDeleting ? "Deleting..." : "Yes, Delete User"}
        </button>
      </div>
    </div>
  </div>
);
