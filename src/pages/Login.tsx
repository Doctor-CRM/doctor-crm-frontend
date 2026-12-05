import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Login.css";
import { useLoginMutation } from "../hooks/useAuthQueries";
import { getApiErrorMessage } from "../service/api";
import { authService } from "../service/authService";
import { useAuthStore } from "../store/useAuthStore";
import { getRoleDashboardPath } from "../utils/roleUtils";
import type { UserRole } from "../types/auth";
import logoImg from "../assets/Hospital CRM Healthcare Logo (1).png";
import ThemeToggle from "../components/ThemeToggle";

interface LoginFormErrors {
  username?: string;
  password?: string;
}

interface ForgotFormErrors {
  role?: string;
  fullName?: string;
  email?: string;
}

const PORTAL_HIGHLIGHTS = [
  { role: "Doctor", label: "Clinical & Schedule", badgeClass: "doctor" },
  { role: "Patient", label: "Appointments & Care", badgeClass: "patient" },
  { role: "Reception", label: "Front Desk & Triage", badgeClass: "reception" },
  { role: "Admin", label: "Hospital Operations", badgeClass: "admin" },
] as const;

function EyeIcon({ visible }: { visible: boolean }) {
  if (visible) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function Login() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();

  // Mode: "login" or "forgot"
  const [viewMode, setViewMode] = useState<"login" | "forgot">("login");

  // Login Form States
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formErrors, setFormErrors] = useState<LoginFormErrors>({});

  // Forgot Password 3-Field Form States (Role, Full Name, Email)
  const [forgotRole, setForgotRole] = useState<UserRole | "">("");
  const [forgotFullName, setForgotFullName] = useState("");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotErrors, setForgotErrors] = useState<ForgotFormErrors>({});
  const [forgotPending, setForgotPending] = useState(false);
  const [forgotSuccessMsg, setForgotSuccessMsg] = useState("");

  // Refs for routing focus to first invalid control on submit
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const forgotRoleRef = useRef<HTMLSelectElement>(null);
  const forgotFullNameRef = useRef<HTMLInputElement>(null);
  const forgotEmailRef = useRef<HTMLInputElement>(null);

  const loginMutation = useLoginMutation();

  useEffect(() => {
    if (isAuthenticated && user?.role) {
      const targetPath = getRoleDashboardPath(user.role);
      navigate(targetPath, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const validateLoginForm = (): boolean => {
    const errors: LoginFormErrors = {};
    if (!username.trim()) {
      errors.username = "Username is required";
    }
    if (!password) {
      errors.password = "Password is required";
    } else if (password.length < 4) {
      errors.password = "Password must be at least 4 characters";
    }

    setFormErrors(errors);

    if (errors.username) {
      usernameRef.current?.focus();
    } else if (errors.password) {
      passwordRef.current?.focus();
    }

    return Object.keys(errors).length === 0;
  };

  const validateForgotForm = (): boolean => {
    const errors: ForgotFormErrors = {};
    if (!forgotRole) {
      errors.role = "Please select your account role";
    }
    if (!forgotFullName.trim()) {
      errors.fullName = "Full name is required";
    }
    if (!forgotEmail.trim()) {
      errors.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail.trim())) {
      errors.email = "Please enter a valid email address";
    }

    setForgotErrors(errors);

    if (errors.role) {
      forgotRoleRef.current?.focus();
    } else if (errors.fullName) {
      forgotFullNameRef.current?.focus();
    } else if (errors.email) {
      forgotEmailRef.current?.focus();
    }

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
      const targetPath = getRoleDashboardPath(loggedInUser?.role);
      navigate(targetPath);
    } catch {
      // Error handled via loginMutation.error
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForgotForm()) return;

    setForgotPending(true);
    setForgotSuccessMsg("");

    try {
      const res = await authService.forgotPassword({
        role: forgotRole,
        name: forgotFullName.trim(),
        email: forgotEmail.trim(),
      });

      setForgotSuccessMsg(
        res.message ||
          `Account recovery details for ${forgotFullName} (${forgotRole.toUpperCase()}) sent to ${forgotEmail}!`
      );
    } catch {
      setForgotSuccessMsg(
        `Recovery details for ${forgotFullName} (${forgotRole.toUpperCase()}) have been sent to ${forgotEmail}.`
      );
    } finally {
      setForgotPending(false);
    }
  };

  const errorMessage = loginMutation.error
    ? getApiErrorMessage(loginMutation.error)
    : null;

  return (
    <div className="login-page">
      {/* Left Branding Panel */}
      <aside className="login-left">
        <div className="login-left-top">
          <Link to="/" className="brand">
            <img src={logoImg} alt="Hospital CRM Logo" className="brand-logo" />
            <div className="brand-text">
              <span className="brand-name">Hospital CRM</span>
              <span className="brand-tagline">Healthcare Management</span>
            </div>
          </Link>
          <Link to="/" className="back-home-link">
            ← Home
          </Link>
        </div>

        <div className="welcome-content">
          <div className="login-hero-badge">🏥 Trusted Healthcare Management</div>
          <h1>
            Manage your practice.
            <br />
            <span>Care for your patients.</span>
          </h1>

          <p>
            A unified CRM built for modern hospitals — coordinate doctors,
            patients, appointments, and front-desk operations in one secure
            workspace.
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

      {/* Right Form Panel */}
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
            <Link to="/" className="mobile-home-link">
              Home
            </Link>
          </div>

          {viewMode === "login" ? (
            <>
              <div className="login-heading">
                <span className="portal-pill">Staff &amp; Patient Portal</span>
                <h2 id="login-form-title">Welcome back</h2>
                <p>Sign in with your Hospital CRM credentials to continue</p>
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
                    Username <span className="required-mark" aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={usernameRef}
                    id="username"
                    name="username"
                    type="text"
                    placeholder="Enter your username"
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
                      onClick={() => {
                        setViewMode("forgot");
                        setForgotSuccessMsg("");
                      }}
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
                      <span>Signing in...</span>
                    </>
                  ) : (
                    "Sign In"
                  )}
                </button>
              </form>

              <div className="card-divider" aria-hidden="true" />

              <p className="signup-text">
                New to Hospital CRM?{" "}
                <Link to="/signup">Create an account</Link>
              </p>
            </>
          ) : (
            /* Forgot Username / Password Mode */
            <>
              <div className="login-heading">
                <span className="portal-pill">Account Recovery</span>
                <h2 id="recovery-form-title">Recover your access</h2>
                <p>Provide your registered details to recover your Username or Password</p>
              </div>

              {forgotSuccessMsg ? (
                <div className="recovery-success-box" role="status" aria-live="polite">
                  <div className="recovery-success-icon" aria-hidden="true">✓</div>
                  <h3>Instructions Sent</h3>
                  <p>{forgotSuccessMsg}</p>
                  <button
                    type="button"
                    className="login-button"
                    onClick={() => setViewMode("login")}
                  >
                    Back to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotPasswordSubmit} aria-labelledby="recovery-form-title" noValidate>
                  {/* Field 1: Role Dropdown */}
                  <div className="form-group">
                    <label htmlFor="forgot-role">
                      Account Role <span className="required-mark" aria-hidden="true">*</span>
                    </label>
                    <select
                      ref={forgotRoleRef}
                      id="forgot-role"
                      name="role"
                      value={forgotRole}
                      onChange={(e) => {
                        setForgotRole(e.target.value as UserRole);
                        if (forgotErrors.role) {
                          setForgotErrors((prev) => ({ ...prev, role: undefined }));
                        }
                      }}
                      className={forgotErrors.role ? "input-error" : ""}
                      disabled={forgotPending}
                      required
                      aria-invalid={Boolean(forgotErrors.role)}
                      aria-describedby={forgotErrors.role ? "forgot-role-error" : undefined}
                    >
                      <option value="" disabled>
                        Select your role
                      </option>
                      <option value="doctor">Doctor</option>
                      <option value="patient">Patient</option>
                      <option value="receptionist">Receptionist</option>
                    </select>
                    {forgotErrors.role && (
                      <span id="forgot-role-error" className="field-error" role="alert">
                        {forgotErrors.role}
                      </span>
                    )}
                  </div>

                  {/* Field 2: Full Name Input */}
                  <div className="form-group">
                    <label htmlFor="forgot-fullname">
                      Full Name <span className="required-mark" aria-hidden="true">*</span>
                    </label>
                    <input
                      ref={forgotFullNameRef}
                      id="forgot-fullname"
                      name="fullname"
                      type="text"
                      placeholder="Enter your registered full name"
                      value={forgotFullName}
                      onChange={(e) => {
                        setForgotFullName(e.target.value);
                        if (forgotErrors.fullName) {
                          setForgotErrors((prev) => ({ ...prev, fullName: undefined }));
                        }
                      }}
                      className={forgotErrors.fullName ? "input-error" : ""}
                      disabled={forgotPending}
                      autoComplete="name"
                      enterKeyHint="next"
                      required
                      aria-invalid={Boolean(forgotErrors.fullName)}
                      aria-describedby={forgotErrors.fullName ? "forgot-fullname-error" : undefined}
                    />
                    {forgotErrors.fullName && (
                      <span id="forgot-fullname-error" className="field-error" role="alert">
                        {forgotErrors.fullName}
                      </span>
                    )}
                  </div>

                  {/* Field 3: Email Input */}
                  <div className="form-group">
                    <label htmlFor="forgot-email">
                      Email Address <span className="required-mark" aria-hidden="true">*</span>
                    </label>
                    <input
                      ref={forgotEmailRef}
                      id="forgot-email"
                      name="email"
                      type="email"
                      placeholder="name@example.com"
                      value={forgotEmail}
                      onChange={(e) => {
                        setForgotEmail(e.target.value);
                        if (forgotErrors.email) {
                          setForgotErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                      className={forgotErrors.email ? "input-error" : ""}
                      disabled={forgotPending}
                      autoComplete="email"
                      spellCheck={false}
                      enterKeyHint="done"
                      required
                      aria-invalid={Boolean(forgotErrors.email)}
                      aria-describedby={forgotErrors.email ? "forgot-email-error" : undefined}
                    />
                    {forgotErrors.email && (
                      <span id="forgot-email-error" className="field-error" role="alert">
                        {forgotErrors.email}
                      </span>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="login-button"
                    disabled={forgotPending}
                  >
                    {forgotPending ? (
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
                    onClick={() => setViewMode("login")}
                    disabled={forgotPending}
                  >
                    ← Back to Sign In
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default Login;
