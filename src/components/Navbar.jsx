import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

export const Navbar = () => {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const goToDashboard = () => {
    if (hasRole("ADMIN")) {
      navigate("/admin");
    } else if (hasRole("DOCTOR")) {
      navigate("/doctor");
    } else if (hasRole("PATIENT")) {
      navigate("/patient");
    } else {
      navigate("/doctors");
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => navigate("/")}
        >
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="brand-name">ABC Hospital</span>
        </button>

        <nav className="navbar-actions" aria-label="Main navigation">
          {user ? (
            <>
              <span className="navbar-user">Hi, {user.username}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={goToDashboard}
              >
                Dashboard
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => navigate("/login")}
              >
                Login
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigate("/register")}
              >
                Register
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};
