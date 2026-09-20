import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

function Navbar() {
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
