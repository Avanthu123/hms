import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { loginUser } from "../api/hmsApi";
import { useAuth } from "../context/useAuth";

export const LoginPage = () => {
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState(location.state?.message || "");
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");
    setSubmitting(true);

    try {
      const response = await loginUser({ username, password });
      const data = response.data;
      const roles = Array.isArray(data.roles) ? data.roles : [];

      login(data);

      if (roles.includes("ADMIN")) {
        navigate("/admin");
      } else if (roles.includes("DOCTOR")) {
        navigate("/doctor");
      } else if (roles.includes("PATIENT")) {
        navigate("/patient");
      } else {
        navigate("/doctors");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Invalid username or password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-subtitle">
            Sign in to manage your appointments at ABC Hospital.
          </p>
        </div>

        {infoMessage && <div className="alert alert-success">{infoMessage}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="stack-form">
          <div className="field">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Login"}
          </button>
        </form>

        <p className="auth-footer">
          New patient? <Link to="/register">Register here</Link>
        </p>
      </div>
    </div>
  );
};
