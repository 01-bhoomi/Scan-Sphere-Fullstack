import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const getInitialTheme = () => {
  try {
    return localStorage.getItem("theme") || "dark";
  } catch (err) {
    return "dark";
  }
};

export default function Navbar() {
  const [theme, setTheme] = useState(getInitialTheme);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch (err) {
      // ignore: theme just will not be remembered
    }
  }, [theme]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">

        <Link to="/" className="brand" aria-label="Scan Sphere home">
          <svg className="brand-logo" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
            <defs>
              <linearGradient id="logo-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#38bdf8" />
                <stop offset="1" stopColor="#6366f1" />
              </linearGradient>
            </defs>
            <rect width="32" height="32" rx="8" fill="url(#logo-grad)" />
            <rect x="6" y="6" width="7" height="7" rx="1.5" fill="none" stroke="#fff" strokeWidth="2" />
            <rect x="19" y="6" width="7" height="7" rx="1.5" fill="none" stroke="#fff" strokeWidth="2" />
            <rect x="6" y="19" width="7" height="7" rx="1.5" fill="none" stroke="#fff" strokeWidth="2" />
            <circle cx="22.5" cy="22.5" r="4.5" fill="#fff" />
          </svg>
          <b className="brand-text">
            Scan<span>Sphere</span>
          </b>
        </Link>
        
        <nav className="nav-links">
          <NavLink to="/" end>
            Home
          </NavLink>
          {user ? (
            <>
              <NavLink to="/dashboard">Dashboard</NavLink>
              <span className="hello">Hi, {user.name.split(" ")[0]}</span>
              <button type="button" className="btn sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink to="/signup" className="btn primary sm">
                Sign up
              </NavLink>
            </>
          )}
          <button
            type="button"
            className="icon-btn"
            aria-label="Toggle theme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? "\u2600" : "\u263E"}
          </button>
        </nav>
      </div>
    </header>
  );
}