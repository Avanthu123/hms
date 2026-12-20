import { useCallback, useEffect, useState } from "react";
import {
  addSpecialization,
  createDoctor,
  getAllAppointments,
  getAllDoctors,
  getAllSpecializations,
  getAllUsers,
} from "../api/hmsApi";
import { formatStatus } from "../utils/date";

const EMPTY_DOCTOR_FORM = {
  username: "",
  email: "",
  password: "",
  fullName: "",
  specializationId: "",
  licenseNumber: "",
  qualification: "",
  experienceYears: "",
  consultationFee: "",
  phone: "",
};

export const AdminDashboard = () => {
  const [specializations, setSpecializations] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [activeTab, setActiveTab] = useState("doctors");

  // Add Specialization form
  const [specName, setSpecName] = useState("");
  const [specDesc, setSpecDesc] = useState("");
  const [submittingSpec, setSubmittingSpec] = useState(false);

  // Add Doctor form
  const [doctorForm, setDoctorForm] = useState(EMPTY_DOCTOR_FORM);
  const [submittingDoc, setSubmittingDoc] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchAllAdminData = useCallback(async () => {
    const [specRes, docRes, userRes, apptRes] = await Promise.all([
      getAllSpecializations(),
      getAllDoctors(),
      getAllUsers(),
      getAllAppointments(),
    ]);
    return {
      specializations: specRes.data,
      doctors: docRes.data,
      users: userRes.data,
      appointments: apptRes.data,
    };
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const data = await fetchAllAdminData();
      setSpecializations(data.specializations);
      setDoctors(data.doctors);
      setUsers(data.users);
      setAppointments(data.appointments);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load admin data");
    }
  }, [fetchAllAdminData]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const data = await fetchAllAdminData();
        if (!cancelled) {
          setSpecializations(data.specializations);
          setDoctors(data.doctors);
          setUsers(data.users);
          setAppointments(data.appointments);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || "Failed to load admin data");
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [fetchAllAdminData]);

  const handleAddSpecialization = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmittingSpec(true);

    try {
      const trimmedName = specName.trim();
      await addSpecialization(trimmedName, specDesc.trim());
      setMessage(`Specialization "${trimmedName}" added!`);
      setSpecName("");
      setSpecDesc("");
      await refreshData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not add specialization");
    } finally {
      setSubmittingSpec(false);
    }
  };

  const handleDoctorChange = (e) => {
    setDoctorForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmittingDoc(true);

    try {
      await createDoctor({
        ...doctorForm,
        specializationId: Number(doctorForm.specializationId),
        experienceYears: Number(doctorForm.experienceYears),
        consultationFee: Number(doctorForm.consultationFee),
      });
      setMessage(`Doctor "${doctorForm.fullName}" added!`);
      setDoctorForm(EMPTY_DOCTOR_FORM);
      await refreshData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not add doctor");
    } finally {
      setSubmittingDoc(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">
            Manage hospital departments, doctors, and clinic records.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {/* Quick counts */}
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Specializations</span>
          <span className="stat-value">{specializations.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Doctors</span>
          <span className="stat-value">{doctors.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Users</span>
          <span className="stat-value">{users.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Appointments</span>
          <span className="stat-value">{appointments.length}</span>
        </div>
      </div>

      {/* Add Specialization */}
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Add Specialization</h2>
          <p className="panel-subtitle">
            Create a new department before assigning doctors to it.
          </p>
        </div>
        <form onSubmit={handleAddSpecialization} className="inline-form">
          <div className="field">
            <label htmlFor="spec-name">Name</label>
            <input
              id="spec-name"
              placeholder="e.g. Cardiology"
              value={specName}
              onChange={(e) => setSpecName(e.target.value)}
              required
            />
          </div>
          <div className="field field-grow">
            <label htmlFor="spec-desc">Description</label>
            <input
              id="spec-desc"
              placeholder="Brief overview of the department"
              value={specDesc}
              onChange={(e) => setSpecDesc(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submittingSpec}
          >
            {submittingSpec ? "Adding..." : "Add Specialization"}
          </button>
        </form>
      </section>

      {/* Add Doctor */}
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Add Doctor</h2>
          <p className="panel-subtitle">
            Register a new doctor account and consultation details.
          </p>
        </div>
        <form onSubmit={handleAddDoctor} className="form-grid-2">
          <div className="field">
            <label htmlFor="doc-username">Username</label>
            <input
              id="doc-username"
              name="username"
              placeholder="Username"
              value={doctorForm.username}
              onChange={handleDoctorChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="doc-email">Email</label>
            <input
              id="doc-email"
              name="email"
              type="email"
              placeholder="doctor@abchospital.org"
              value={doctorForm.email}
              onChange={handleDoctorChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="doc-password">Password</label>
            <input
              id="doc-password"
              name="password"
              type="password"
              placeholder="Temporary password"
              value={doctorForm.password}
              onChange={handleDoctorChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="doc-fullName">Full Name</label>
            <input
              id="doc-fullName"
              name="fullName"
              placeholder="Dr. Full Name"
              value={doctorForm.fullName}
              onChange={handleDoctorChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="doc-spec">Specialization</label>
            <select
              id="doc-spec"
              name="specializationId"
              value={doctorForm.specializationId}
              onChange={handleDoctorChange}
              required
            >
              <option value="">Select Specialization</option>
              {specializations.map((s) => (
                <option key={s.specializationId} value={s.specializationId}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="doc-license">License Number</label>
            <input
              id="doc-license"
              name="licenseNumber"
              placeholder="Medical license number"
              value={doctorForm.licenseNumber}
              onChange={handleDoctorChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="doc-qualification">Qualification</label>
            <input
              id="doc-qualification"
              name="qualification"
              placeholder="e.g. MBBS, MD"
              value={doctorForm.qualification}
              onChange={handleDoctorChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="doc-experience">Experience (years)</label>
            <input
              id="doc-experience"
              name="experienceYears"
              type="number"
              min="0"
              placeholder="Years"
              value={doctorForm.experienceYears}
              onChange={handleDoctorChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="doc-fee">Consultation Fee (₹)</label>
            <input
              id="doc-fee"
              name="consultationFee"
              type="number"
              min="0"
              step="0.01"
              placeholder="Amount in ₹"
              value={doctorForm.consultationFee}
              onChange={handleDoctorChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="doc-phone">Phone</label>
            <input
              id="doc-phone"
              name="phone"
              type="tel"
              placeholder="Contact number"
              value={doctorForm.phone}
              onChange={handleDoctorChange}
              required
            />
          </div>
          <div className="form-grid-full">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submittingDoc}
            >
              {submittingDoc ? "Adding doctor..." : "Add Doctor"}
            </button>
          </div>
        </form>
      </section>

      {/* Directory tabs */}
      <section className="panel">
        <div className="tabs" role="tablist" aria-label="Hospital records">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "doctors"}
            className={activeTab === "doctors" ? "tab tab-active" : "tab"}
            onClick={() => setActiveTab("doctors")}
          >
            Doctors ({doctors.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "specializations"}
            className={
              activeTab === "specializations" ? "tab tab-active" : "tab"
            }
            onClick={() => setActiveTab("specializations")}
          >
            Specializations ({specializations.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "users"}
            className={activeTab === "users" ? "tab tab-active" : "tab"}
            onClick={() => setActiveTab("users")}
          >
            Users ({users.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "appointments"}
            className={activeTab === "appointments" ? "tab tab-active" : "tab"}
            onClick={() => setActiveTab("appointments")}
          >
            Appointments ({appointments.length})
          </button>
        </div>

        {activeTab === "doctors" &&
          (doctors.length === 0 ? (
            <p className="empty-state">No doctors added yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Specialization</th>
                    <th>Qualification</th>
                    <th>Experience</th>
                    <th>Fee</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doc) => (
                    <tr key={doc.doctorId}>
                      <td className="num">#{doc.doctorId}</td>
                      <td className="cell-strong">{doc.fullName}</td>
                      <td>
                        <span className="tag">
                          {doc.specialization?.name || "General"}
                        </span>
                      </td>
                      <td>{doc.qualification}</td>
                      <td className="num">{doc.experienceYears} yrs</td>
                      <td className="num">₹{doc.consultationFee}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {activeTab === "specializations" &&
          (specializations.length === 0 ? (
            <p className="empty-state">No specializations added yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {specializations.map((spec) => (
                    <tr key={spec.specializationId}>
                      <td className="num">#{spec.specializationId}</td>
                      <td className="cell-strong">{spec.name}</td>
                      <td>{spec.description || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {activeTab === "users" &&
          (users.length === 0 ? (
            <p className="empty-state">No users found.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Roles</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.userId}>
                      <td className="num">#{u.userId}</td>
                      <td className="cell-strong">{u.username}</td>
                      <td>{u.email}</td>
                      <td>
                        <div className="action-row">
                          {(u.roles || []).map((r) => (
                            <span key={r} className="tag">
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge badge-${(u.accountStatus || "").toLowerCase()}`}
                        >
                          {formatStatus(u.accountStatus)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {activeTab === "appointments" &&
          (appointments.length === 0 ? (
            <p className="empty-state">No appointments recorded yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Token #</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Reason</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((appt) => (
                    <tr key={appt.appointmentId}>
                      <td className="num cell-strong">#{appt.tokenNumber}</td>
                      <td>{appt.patient?.fullName || appt.patientId}</td>
                      <td>{appt.doctor?.fullName || appt.doctorId}</td>
                      <td className="num">{appt.appointmentDate}</td>
                      <td>{appt.reason}</td>
                      <td>
                        <span
                          className={`badge badge-${(appt.status || "").toLowerCase()}`}
                        >
                          {formatStatus(appt.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
      </section>
    </div>
  );
};
