import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerPatient } from "../api/hmsApi";
import { getTodayLocal } from "../utils/date";

export const RegisterPage = () => {
  const today = getTodayLocal();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    fullName: "",
    dateOfBirth: "",
    gender: "MALE",
    phone: "",
    address: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await registerPatient(formData);
      navigate("/login", {
        state: { message: "Registration successful! Please log in." },
      });
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap auth-wrap-wide">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Patient Registration</h1>
          <p className="auth-subtitle">
            Create your patient profile to book appointments with our doctors.
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid-2">
          <div className="field">
            <label htmlFor="reg-username">Username</label>
            <input
              id="reg-username"
              name="username"
              placeholder="Choose a username"
              value={formData.username}
              onChange={handleChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              name="password"
              type="password"
              placeholder="Create a password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="reg-fullName">Full Name</label>
            <input
              id="reg-fullName"
              name="fullName"
              placeholder="Your full name"
              value={formData.fullName}
              onChange={handleChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="reg-dob">Date of Birth</label>
            <input
              id="reg-dob"
              name="dateOfBirth"
              type="date"
              max={today}
              value={formData.dateOfBirth}
              onChange={handleChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="reg-gender">Gender</label>
            <select
              id="reg-gender"
              name="gender"
              value={formData.gender}
              onChange={handleChange}
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
              <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="reg-phone">Phone</label>
            <input
              id="reg-phone"
              name="phone"
              type="tel"
              placeholder="Phone number"
              value={formData.phone}
              onChange={handleChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="reg-address">Address</label>
            <input
              id="reg-address"
              name="address"
              placeholder="Street, city"
              value={formData.address}
              onChange={handleChange}
            />
          </div>
          <div className="field">
            <label htmlFor="reg-ec-name">Emergency Contact Name</label>
            <input
              id="reg-ec-name"
              name="emergencyContactName"
              placeholder="Contact person"
              value={formData.emergencyContactName}
              onChange={handleChange}
            />
          </div>
          <div className="field">
            <label htmlFor="reg-ec-phone">Emergency Contact Phone</label>
            <input
              id="reg-ec-phone"
              name="emergencyContactPhone"
              type="tel"
              placeholder="Contact phone"
              value={formData.emergencyContactPhone}
              onChange={handleChange}
            />
          </div>

          <div className="form-grid-full">
            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={submitting}
            >
              {submitting ? "Creating account..." : "Register"}
            </button>
          </div>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </div>
  );
};
