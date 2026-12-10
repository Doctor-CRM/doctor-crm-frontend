import { Link, useNavigate } from "react-router-dom";
import "@/features/home/styles/Home.css";
import logoImg from "@/assets/Hospital CRM Healthcare Logo (1).png";
import heroImg from "@/assets/hero-healthcare.svg";
import { useAuthStore } from "@/core/auth/useAuthStore";
import { formatRoleName, getEffectiveUsername, getRoleDashboardPath } from "@/core/utils/roleUtils";
import { ThemeToggle } from "@/shared/components/ThemeToggle";

export function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuthStore();
  const effectiveUsername = getEffectiveUsername(user);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const userDashboardPath = getRoleDashboardPath(user?.role);

  return (
    <div className="home-page">
      <nav className="navbar">
        <div className="home-brand" onClick={() => navigate("/")} style={{ cursor: "pointer" }}>
          <img src={logoImg} alt="Hospital CRM Logo" className="brand-logo-img" />
          <div className="brand-text">
            <span className="brand-name">Hospital CRM</span>
            <span className="brand-tagline">Healthcare Management</span>
          </div>
        </div>

        <div className="nav-buttons">
          <ThemeToggle className="dark-nav" />
          {isAuthenticated ? (
            <>
              <div className="user-pill">
                <span className="user-dot">●</span>
                <span style={{ fontSize: "12px", color: "#94a3b8", marginRight: "2px" }}>
                  Logged in:
                </span>
                <strong style={{ fontFamily: "monospace", color: "#f8fafc" }}>
                  @{effectiveUsername || "user"}
                </strong>
                <span className="user-role-badge">{formatRoleName(user?.role)}</span>
              </div>
              <button onClick={() => navigate(userDashboardPath)} className="btn-nav-primary">
                Dashboard 🚀
              </button>
              <button onClick={handleLogout} className="btn-nav-ghost">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-nav-ghost">Login</Link>
              <Link to="/signup" className="btn-nav-primary">Get Started →</Link>
            </>
          )}
        </div>
      </nav>

      <main className="hero-section">
        <div className="hero-split">
          <div className="hero-content">
            {isAuthenticated ? (
              <div className="hero-badge">
                👋 Active Session: <strong>@{effectiveUsername}</strong> (
                {formatRoleName(user?.role)})
              </div>
            ) : (
              <div className="hero-badge">🏥 Trusted Healthcare Management</div>
            )}
            <h1 className="hero-title">
              Smart Healthcare,
              <br />
              <span className="hero-title-accent">Simplified.</span>
            </h1>
            <p className="hero-subtitle">
              A complete CRM platform for hospitals — manage doctors, patients, appointments, and
              staff all in one place. Built for modern healthcare.
            </p>
            <div className="hero-actions">
              {isAuthenticated ? (
                <Link to={userDashboardPath} className="btn-primary">
                  Go to Dashboard 🚀
                </Link>
              ) : (
                <>
                  <Link to="/signup" className="btn-primary">Get Started — It's Free</Link>
                  <Link to="/login" className="btn-outline">Sign In to Portal</Link>
                </>
              )}
            </div>

            <div className="hero-highlights" aria-label="Platform highlights">
              <span>✓ 4 Role-Based Portals</span>
              <span>✓ Live OPD Queue &amp; Tokens</span>
              <span>✓ Vitals, Lab Cases &amp; Digital Rx</span>
              <span>✓ Integrated OPD Billing</span>
            </div>
          </div>

          <div className="hero-visual">
            <img
              src={heroImg}
              alt="Hospital CRM clinical operations preview"
              className="hero-illustration"
              width={480}
              height={340}
            />
          </div>
        </div>

        <div className="portals-showcase" aria-label="Hospital CRM portals">
          <div className="portal-pill-card doctor">
            <span className="portal-indicator" />
            <div>
              <strong>Doctor Console</strong>
              <span>OPD queue, vitals, cases &amp; Rx</span>
            </div>
          </div>
          <div className="portal-pill-card patient">
            <span className="portal-indicator" />
            <div>
              <strong>Patient Hub</strong>
              <span>Book visits, labs, Rx &amp; bills</span>
            </div>
          </div>
          <div className="portal-pill-card reception">
            <span className="portal-indicator" />
            <div>
              <strong>Reception Desk</strong>
              <span>Walk-in tokens &amp; billing</span>
            </div>
          </div>
          <div className="portal-pill-card admin">
            <span className="portal-indicator" />
            <div>
              <strong>Admin Center</strong>
              <span>Users, roles &amp; system health</span>
            </div>
          </div>
        </div>

        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon-wrap blue">👨‍⚕️</div>
            <h3>Doctor Management</h3>
            <p>
              Manage specialist profiles, duty availability, consultations, and schedules
              effortlessly.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon-wrap sky">🗓️</div>
            <h3>Smart Appointments</h3>
            <p>
              Book, track, and update patient appointments and walk-in OPD tokens in real time.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon-wrap emerald">🩺</div>
            <h3>Vitals, Labs &amp; Rx</h3>
            <p>
              Record vitals, track 5-stage clinical cases, and issue printable digital
              prescriptions.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon-wrap violet">💳</div>
            <h3>Reception &amp; Billing</h3>
            <p>
              Streamline front-desk check-ins, instant fee slips, and integrated OPD payments.
            </p>
          </div>
        </div>
      </main>

      <footer className="home-footer">
        <p>© 2026 Hospital CRM — Built for better healthcare management.</p>
      </footer>
    </div>
  );
}

export default HomePage;
