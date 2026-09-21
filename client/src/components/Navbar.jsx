import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const { error } = await logout();

    if (error) {
      console.error("Logout error:", error.message);
      return;
    }

    navigate("/login", { replace: true });
  };

  // Logged-in user navigation
  if (user) {
    return (
      <header className="navbar user-navbar">
        <Link to="/dashboard" className="logo">
          <span className="logo-mark">D</span>
          <span>Digital Heroes</span>
        </Link>

        <nav className="nav-links user-nav-links">
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/scores">Scores</Link>
          <Link to="/charities">Charity</Link>
          <Link to="/draw">Monthly Draw</Link>
          <Link to="/subscription">Subscription</Link>
          <Link to="/winner-proof">Winnings</Link>

          {profile?.role === "admin" && <Link to="/admin">Admin</Link>}
        </nav>

        <div className="nav-actions user-nav-actions">
          <span className="user-nav-name">
            {profile?.full_name || "Member"}
          </span>

          <button
            type="button"
            className="login-link user-logout-button"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>
    );
  }

  // Public navigation
  return (
    <header className="navbar">
      <Link to="/" className="logo">
        <span className="logo-mark">D</span>
        <span>Digital Heroes</span>
      </Link>

      <nav className="nav-links">
        <a href="#how-it-works">How It Works</a>
        <a href="#prizes">Prizes</a>
        <a href="#charity">Charity</a>
      </nav>

      <div className="nav-actions">
        <Link to="/login" className="login-link">
          Login
        </Link>

        <Link to="/register" className="nav-cta">
          Subscribe
          <ArrowRight size={16} />
        </Link>
      </div>
    </header>
  );
}

export default Navbar;
