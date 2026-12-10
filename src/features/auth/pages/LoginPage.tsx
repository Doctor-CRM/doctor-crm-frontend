import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "@/features/auth/styles/Login.css";
import logoImg from "@/assets/Hospital CRM Healthcare Logo (1).png";
import { getApiErrorMessage } from "@/core/api/httpClient";
import { useLoginMutation } from "@/core/auth/useAuthQueries";
import { useAuthStore } from "@/core/auth/useAuthStore";
import { getRoleDashboardPath } from "@/core/utils/roleUtils";
import { ThemeToggle } from "@/shared/components/ThemeToggle";
import { EyeIcon } from "@/features/auth/components/EyeIcon";
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm";
import { PatientRegisterForm } from "@/features/auth/components/PatientRegisterForm";

interface LoginFormErrors {
  username?: string;
  password?: string;
}

const PORTAL_HIGHLIGHTS = [
  { role: "Patient", label: "Default Signup Portal", badgeClass: "patient" },
  { role: "Doctor", label: "Admin-Assigned Only", badgeClass: "doctor" },
  { role: "Reception", label: "Admin-Assigned Only", badgeClass: "reception" },
  { role: "Admin", label: "Full Role & System Control", badgeClass: "admin" },
] as const;

export function LoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();

  const [viewMode, setViewMode] = useState<"login" | "forgot">("login");
  const [authOption, setAuthOption] = useState<"login" | "registerPatient">("login");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formErrors, setFormErrors] = useState<LoginFormErrors>({});

  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const loginMutation = useLoginMutation();

  useEffect(() => {
    if (isAuthenticated && user?.role) {
      navigate(getRoleDashboardPath(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const validateLoginForm = (): boolean => {
    const errors: LoginFormErrors = {};
    if (!username.trim()) errors.username = "Username or email is required";
    if (!password) errors.password = "Password is required";
    else if (password.length < 4) errors.password = "Password must be at least 4 characters";

    setFormErrors(errors);
    if (errors.username) usernameRef.current?.focus();
    else if (errors.password) passwordRef.current?.focus();

    return Object.keys(errors).length === 0;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateLoginForm()) return;

    try {
      const response = await loginMutation.mutateAsync({
        username: username.trim(),
        password,
      });
      const loggedInUser = response.user || response.data || useAuthStore.getState().user;
      navigate(getRoleDashboardPath(loggedInUser?.role));
    } catch {
      // Displayed via loginMutation.error
    }
  };

  const errorMessage = loginMutation.error ? getApiErrorMessage(loginMutation.error) : null;

  return (
    <div className="login-page">
      <aside className="login-left">
        <div className="login-left-top">
          <Link to="/" className="brand">
            <img src={logoImg} alt="Hospital CRM Logo" className="brand-logo" />
            <div className="brand-text">
              <span className="brand-name">Hospital CRM</span>
              <span className="brand-tagline">Healthcare Management</span>
            </div>
          </Link>
          <Link to="/" className="back-home-link">← Home</Link>
        </div>

        <div className="welcome-content">
          <div className="login-hero-badge">🏥 Trusted Healthcare Management</div>
          <h1>
            Manage your practice.
            <br />
            <span>Care for your patients.</span>
          </h1>
          <p>
            A unified CRM built for modern hospitals — coordinate doctors, patients, appointments,
            and front-desk operations in one secure workspace.
          </p>

          <div className="portal-grid" aria-label="Supported hospital portals">
            {PORTAL_HIGHLIGHTS.map((item) => (
              <div key={item.role} className="portal-chip">
                <span className={`portal-dot ${item.badgeClass}`} aria-hidden="true" />
                <div className="portal-chip-text">
                  <strong>{item.role}</strong>
                  <span>{item.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="left-footer">
          <span>© 2026 Hospital CRM</span>
          <span className="footer-sep" aria-hidden="true">•</span>
          <span>Secure Clinical Portal</span>
        </div>
      </aside>

      <main className="login-right">
        <div style={{ position: "fixed", top: "18px", right: "22px", zIndex: 20 }}>
          <ThemeToggle />
        </div>
        <div className="login-card">
          <div className="mobile-header">
            <Link to="/" className="mobile-brand">
              <img src={logoImg} alt="Hospital CRM Logo" className="brand-logo mobile" />
              <div className="brand-text">
                <span className="brand-name dark">Hospital CRM</span>
                <span className="brand-tagline">Healthcare Management</span>
              </div>
            </Link>
            <Link to="/" className="mobile-home-link">Home</Link>
          </div>

          {viewMode === "login" ? (
            <>
              <div className="auth-mode-tabs" role="tablist" aria-label="Login or Patient Registration">
                <button
                  type="button"
                  role="tab"
                  aria-selected={authOption === "login"}
                  className={`auth-mode-tab ${authOption === "login" ? "active" : ""}`}
                  onClick={() => setAuthOption("login")}
                >
                  Login
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authOption === "registerPatient"}
                  className={`auth-mode-tab ${authOption === "registerPatient" ? "active" : ""}`}
                  onClick={() => setAuthOption("registerPatient")}
                >
                  Register as Patient
                </button>
              </div>

              {authOption === "login" ? (
                <>
                  <div className="login-heading">
                    <span className="portal-pill">Patient &amp; Staff Login</span>
                    <h2 id="login-form-title">Login to Your Portal</h2>
                    <p>
                      Enter your Username or Email and Password. Doctor, Receptionist &amp; Admin
                      portals open automatically when assigned by Admin.
                    </p>
                  </div>

                  {errorMessage && (
                    <div className="alert-banner error" role="alert" aria-live="polite">
                      <span className="alert-icon" aria-hidden="true">⚠️</span>
                      <div>{errorMessage}</div>
                    </div>
                  )}

                  <form onSubmit={handleLogin} aria-labelledby="login-form-title" noValidate>
                    <div className="form-group">
                      <label htmlFor="username">
                        Username or Email <span className="required-mark" aria-hidden="true">*</span>
                      </label>
                      <input
                        ref={usernameRef}
                        id="username"
                        name="username"
                        type="text"
                        placeholder="Enter your username or email"
                        value={username}
                        onChange={(e) => {
                          setUsername(e.target.value);
                          if (formErrors.username) {
                            setFormErrors((prev) => ({ ...prev, username: undefined }));
                          }
                        }}
                        className={formErrors.username ? "input-error" : ""}
                        disabled={loginMutation.isPending}
                        autoComplete="username"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="next"
                        required
                        aria-invalid={Boolean(formErrors.username)}
                        aria-describedby={formErrors.username ? "username-error" : undefined}
                      />
                      {formErrors.username && (
                        <span id="username-error" className="field-error" role="alert">
                          {formErrors.username}
                        </span>
                      )}
                    </div>

                    <div className="form-group">
                      <div className="form-group-header">
                        <label htmlFor="password">
                          Password <span className="required-mark" aria-hidden="true">*</span>
                        </label>
                        <button
                          type="button"
                          className="forgot-password-link"
                          onClick={() => setViewMode("forgot")}
                        >
                          Forgot Username / Password?
                        </button>
                      </div>

                      <div className="password-input-wrapper">
                        <input
                          ref={passwordRef}
                          id="password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter your password"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (formErrors.password) {
                              setFormErrors((prev) => ({ ...prev, password: undefined }));
                            }
                          }}
                          className={formErrors.password ? "input-error" : ""}
                          disabled={loginMutation.isPending}
                          autoComplete="current-password"
                          enterKeyHint="done"
                          required
                          aria-invalid={Boolean(formErrors.password)}
                          aria-describedby={formErrors.password ? "password-error" : undefined}
                        />
                        <button
                          type="button"
                          className="toggle-password-btn"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-pressed={showPassword}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          <EyeIcon visible={showPassword} />
                          <span>{showPassword ? "Hide" : "Show"}</span>
                        </button>
                      </div>
                      {formErrors.password && (
                        <span id="password-error" className="field-error" role="alert">
                          {formErrors.password}
                        </span>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="login-button"
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? (
                        <>
                          <span className="spinner" aria-hidden="true" />
                          <span>Logging in...</span>
                        </>
                      ) : (
                        "Login"
                      )}
                    </button>
                  </form>

                  <div className="card-divider" aria-hidden="true" />

                  <p className="signup-text">
                    New patient?{" "}
                    <button
                      type="button"
                      className="forgot-password-link"
                      onClick={() => setAuthOption("registerPatient")}
                    >
                      Register as Patient
                    </button>
                  </p>
                </>
              ) : (
                <PatientRegisterForm
                  onSuccessLoginClick={(generated) => {
                    setUsername(generated);
                    setPassword("");
                    setAuthOption("login");
                  }}
                  onSwitchToLogin={() => setAuthOption("login")}
                />
              )}
            </>
          ) : (
            <ForgotPasswordForm onBackToLogin={() => setViewMode("login")} />
          )}
        </div>
      </main>
    </div>
  );
}

export default LoginPage;
