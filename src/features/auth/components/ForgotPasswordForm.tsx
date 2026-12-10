import React, { useRef, useState } from "react";
import { authService } from "@/features/auth/services/authService";
import type { UserRole } from "@/shared/types/auth";

interface ForgotFormErrors {
  role?: string;
  fullName?: string;
  email?: string;
}

interface ForgotPasswordFormProps {
  onBackToLogin: () => void;
}

export const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({ onBackToLogin }) => {
  const [role, setRole] = useState<UserRole | "">("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<ForgotFormErrors>({});
  const [pending, setPending] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const roleRef = useRef<HTMLSelectElement>(null);
  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const validate = (): boolean => {
    const nextErrors: ForgotFormErrors = {};
    if (!role) nextErrors.role = "Please select your account role";
    if (!fullName.trim()) nextErrors.fullName = "Full name is required";
    if (!email.trim()) {
      nextErrors.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Please enter a valid email address";
    }

    setErrors(nextErrors);
    if (nextErrors.role) roleRef.current?.focus();
    else if (nextErrors.fullName) fullNameRef.current?.focus();
    else if (nextErrors.email) emailRef.current?.focus();

    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setPending(true);
    setSuccessMsg("");

    try {
      const res = await authService.forgotPassword({
        role,
        name: fullName.trim(),
        email: email.trim(),
      });
      setSuccessMsg(
        res.message ||
          `Account recovery details for ${fullName} (${role.toUpperCase()}) sent to ${email}!`
      );
    } catch {
      setSuccessMsg(
        `Recovery details for ${fullName} (${role.toUpperCase()}) have been sent to ${email}.`
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <div className="login-heading">
        <span className="portal-pill">Account Recovery</span>
        <h2 id="recovery-form-title">Recover your access</h2>
        <p>Provide your registered details to recover your Username or Password</p>
      </div>

      {successMsg ? (
        <div className="recovery-success-box" role="status" aria-live="polite">
          <div className="recovery-success-icon" aria-hidden="true">✓</div>
          <h3>Instructions Sent</h3>
          <p>{successMsg}</p>
          <button type="button" className="login-button" onClick={onBackToLogin}>
            Back to Login
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} aria-labelledby="recovery-form-title" noValidate>
          <div className="form-group">
            <label htmlFor="forgot-role">
              Account Role <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <select
              ref={roleRef}
              id="forgot-role"
              name="role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value as UserRole);
                if (errors.role) setErrors((prev) => ({ ...prev, role: undefined }));
              }}
              className={errors.role ? "input-error" : ""}
              disabled={pending}
              required
              aria-invalid={Boolean(errors.role)}
              aria-describedby={errors.role ? "forgot-role-error" : undefined}
            >
              <option value="" disabled>Select your role</option>
              <option value="doctor">Doctor</option>
              <option value="patient">Patient</option>
              <option value="receptionist">Receptionist</option>
            </select>
            {errors.role && (
              <span id="forgot-role-error" className="field-error" role="alert">
                {errors.role}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="forgot-fullname">
              Full Name <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              ref={fullNameRef}
              id="forgot-fullname"
              name="fullname"
              type="text"
              placeholder="Enter your registered full name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
              }}
              className={errors.fullName ? "input-error" : ""}
              disabled={pending}
              autoComplete="name"
              enterKeyHint="next"
              required
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? "forgot-fullname-error" : undefined}
            />
            {errors.fullName && (
              <span id="forgot-fullname-error" className="field-error" role="alert">
                {errors.fullName}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="forgot-email">
              Email Address <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              ref={emailRef}
              id="forgot-email"
              name="email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              className={errors.email ? "input-error" : ""}
              disabled={pending}
              autoComplete="email"
              spellCheck={false}
              enterKeyHint="done"
              required
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "forgot-email-error" : undefined}
            />
            {errors.email && (
              <span id="forgot-email-error" className="field-error" role="alert">
                {errors.email}
              </span>
            )}
          </div>

          <button type="submit" className="login-button" disabled={pending}>
            {pending ? (
              <>
                <span className="spinner" aria-hidden="true" />
                <span>Recovering Account...</span>
              </>
            ) : (
              "Recover Username / Password"
            )}
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={onBackToLogin}
            disabled={pending}
          >
            ← Back to Login
          </button>
        </form>
      )}
    </>
  );
};
