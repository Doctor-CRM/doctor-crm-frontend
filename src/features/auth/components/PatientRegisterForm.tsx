import React, { useState } from "react";
import { getApiErrorMessage } from "@/core/api/httpClient";
import { useSignupMutation } from "@/core/auth/useAuthQueries";
import { EyeIcon } from "@/features/auth/components/EyeIcon";

interface PatientRegisterFormProps {
  onSuccessLoginClick: (generatedUsername: string) => void;
  onSwitchToLogin: () => void;
}

export const PatientRegisterForm: React.FC<PatientRegisterFormProps> = ({
  onSuccessLoginClick,
  onSwitchToLogin,
}) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const [generatedUsername, setGeneratedUsername] = useState("");

  const signupMutation = useSignupMutation();
  const errorMessage = signupMutation.error ? getApiErrorMessage(signupMutation.error) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors: { name?: string; email?: string; password?: string } = {};

    if (!name.trim()) validationErrors.name = "Full name is required";
    if (!email.trim()) {
      validationErrors.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      validationErrors.email = "Please enter a valid email address";
    }
    if (!password) {
      validationErrors.password = "Password is required";
    } else if (password.length < 6) {
      validationErrors.password = "Password must be at least 6 characters";
    }

    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    try {
      const res = await signupMutation.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        password,
        role: "patient",
      });
      if (res.username) {
        setGeneratedUsername(res.username);
      }
    } catch {
      // Displayed via signupMutation.error
    }
  };

  if (generatedUsername) {
    return (
      <div className="recovery-success-box" role="status" aria-live="polite">
        <div className="recovery-success-icon" aria-hidden="true">✓</div>
        <h3>Patient Account Created!</h3>
        <p>
          Your login username is <strong>{generatedUsername}</strong> (default role:{" "}
          <strong>Patient</strong>). Doctor or Receptionist access can only be enabled by Hospital
          Admin.
        </p>
        <button
          type="button"
          className="login-button"
          onClick={() => onSuccessLoginClick(generatedUsername)}
        >
          Go to Login
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="login-heading">
        <span className="portal-pill">Patient Self-Registration</span>
        <h2 id="patient-reg-title">Register as Patient</h2>
        <p>
          New accounts start as Patient by default. An Admin must assign Doctor, Receptionist, or
          Admin access.
        </p>
      </div>

      {errorMessage && (
        <div className="alert-banner error" role="alert" aria-live="polite">
          <span className="alert-icon" aria-hidden="true">⚠️</span>
          <div>{errorMessage}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} aria-labelledby="patient-reg-title" noValidate>
        <div className="form-group">
          <label htmlFor="reg-name">
            Full Name <span className="required-mark" aria-hidden="true">*</span>
          </label>
          <input
            id="reg-name"
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
            }}
            className={errors.name ? "input-error" : ""}
            disabled={signupMutation.isPending}
            required
          />
          {errors.name && (
            <span className="field-error" role="alert">{errors.name}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="reg-email">
            Email Address <span className="required-mark" aria-hidden="true">*</span>
          </label>
          <input
            id="reg-email"
            type="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
            }}
            className={errors.email ? "input-error" : ""}
            disabled={signupMutation.isPending}
            required
          />
          {errors.email && (
            <span className="field-error" role="alert">{errors.email}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="reg-password">
            Password <span className="required-mark" aria-hidden="true">*</span>
          </label>
          <div className="password-input-wrapper">
            <input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a password (min. 6 characters)"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
              }}
              className={errors.password ? "input-error" : ""}
              disabled={signupMutation.isPending}
              required
            />
            <button
              type="button"
              className="toggle-password-btn"
              onClick={() => setShowPassword((p) => !p)}
            >
              <EyeIcon visible={showPassword} />
              <span>{showPassword ? "Hide" : "Show"}</span>
            </button>
          </div>
          {errors.password && (
            <span className="field-error" role="alert">{errors.password}</span>
          )}
        </div>

        <button type="submit" className="login-button" disabled={signupMutation.isPending}>
          {signupMutation.isPending ? "Creating Patient Account..." : "Register as Patient"}
        </button>
      </form>

      <div className="card-divider" aria-hidden="true" />

      <p className="signup-text">
        Already have an account?{" "}
        <button type="button" className="forgot-password-link" onClick={onSwitchToLogin}>
          Login
        </button>
      </p>
    </>
  );
};
