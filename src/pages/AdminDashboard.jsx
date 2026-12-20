import { useCallback, useEffect, useState } from "react";
import {
  addSpecialization,
  addUserRole,
  bookAppointment,
  cancelAppointment,
  createDoctor,
  createUser,
  deactivateUser,
  getAllAppointments,
  getAllDoctors,
  getAllPatients,
  getAllSpecializations,
  getAllUsers,
  getDoctorQuota,
  rescheduleAppointment,
} from "../api/hmsApi";
import { ScheduleManager } from "../components/ScheduleManager";
import { useAuth } from "../context/useAuth";
import { formatStatus, getTodayLocal } from "../utils/date";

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

const EMPTY_USER_FORM = {
  username: "",
  email: "",
  password: "",
  role: "ADMIN",
};

export const AdminDashboard = () => {
  const { user } = useAuth();
  const today = getTodayLocal();

  const [specializations, setSpecializations] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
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

  // Create User & Role management state
  const [userForm, setUserForm] = useState(EMPTY_USER_FORM);
  const [submittingUser, setSubmittingUser] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState({});
  const [busyUserId, setBusyUserId] = useState(null);

  // Admin book appointment for patient state
  const [bookPatientId, setBookPatientId] = useState("");
  const [bookDoctorId, setBookDoctorId] = useState("");
  const [bookDate, setBookDate] = useState(today);
  const [bookReason, setBookReason] = useState("");
  const [quota, setQuota] = useState(null);
  const [booking, setBooking] = useState(false);

  // Admin appointment modify state
  const [newDates, setNewDates] = useState({});
  const [busyApptId, setBusyApptId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchAllAdminData = useCallback(async () => {
    const [specRes, docRes, patientRes, userRes, apptRes] = await Promise.all([
      getAllSpecializations(),
      getAllDoctors(),
      getAllPatients(),
      getAllUsers(),
      getAllAppointments(),
    ]);
    return {
      specializations: specRes.data,
      doctors: docRes.data,
      patients: patientRes.data,
      users: userRes.data,
      appointments: apptRes.data,
    };
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const data = await fetchAllAdminData();
      setSpecializations(data.specializations);
      setDoctors(data.doctors);
      setPatients(data.patients);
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
          setPatients(data.patients);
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

  // Load daily quota when admin picks doctor & date in booking form
  useEffect(() => {
    if (activeTab !== "appointments" || !bookDoctorId || !bookDate) {
      return;
    }

    let cancelled = false;

    const loadQuota = async () => {
      try {
        const res = await getDoctorQuota(bookDoctorId, bookDate);
        if (!cancelled) {
          setQuota(res.data);
        }
      } catch {
        if (!cancelled) {
          setQuota(null);
        }
      }
    };

    loadQuota();
    return () => {
      cancelled = true;
    };
  }, [activeTab, bookDoctorId, bookDate]);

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

  const handleUserFormChange = (e) => {
    setUserForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmittingUser(true);

    try {
      await createUser(
        userForm.username.trim(),
        userForm.email.trim(),
        userForm.password,
        userForm.role
      );
      setMessage(`User "${userForm.username.trim()}" created with role ${userForm.role}.`);
      setUserForm(EMPTY_USER_FORM);
      await refreshData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not create user");
    } finally {
      setSubmittingUser(false);
    }
  };

  const handleAddRole = async (userId) => {
    const role = selectedRoles[userId] || "ADMIN";
    setError("");
    setMessage("");
    setBusyUserId(userId);

    try {
      await addUserRole(userId, role);
      setMessage(`Role ${role} added to user #${userId}.`);
      await refreshData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not add role");
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDeactivateUser = async (targetUser) => {
    if (!window.confirm(`Deactivate account "${targetUser.username}"?`)) {
      return;
    }

    setError("");
    setMessage("");
    setBusyUserId(targetUser.userId);

    try {
      await deactivateUser(targetUser.userId);
      setMessage(`User "${targetUser.username}" deactivated.`);
      await refreshData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not deactivate user");
    } finally {
      setBusyUserId(null);
    }
  };

  const handleAdminBookAppointment = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setBooking(true);

    try {
      const res = await bookAppointment({
        patientId: Number(bookPatientId),
        doctorId: Number(bookDoctorId),
        bookedByUserId: user.userId,
        appointmentDate: bookDate,
        reason: bookReason.trim(),
      });
      setMessage(
        `Appointment booked! Token #${res.data.tokenNumber} for ${res.data.appointmentDate}`
      );
      setBookReason("");
      setBookPatientId("");
      setBookDoctorId("");
      setQuota(null);
      await refreshData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not book appointment");
    } finally {
      setBooking(false);
    }
  };

  const handleAdminReschedule = async (appointmentId) => {
    const newDate = newDates[appointmentId];
    if (!newDate) {
      setError("Please select a new date first.");
      return;
    }

    setError("");
    setMessage("");
    setBusyApptId(appointmentId);
    try {
      const res = await rescheduleAppointment(appointmentId, newDate);
      setMessage(
        `Appointment rescheduled to ${res.data.appointmentDate} (Token #${res.data.tokenNumber}).`
      );
      setNewDates((prev) => {
        const next = { ...prev };
        delete next[appointmentId];
        return next;
      });
      await refreshData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not reschedule appointment");
    } finally {
      setBusyApptId(null);
    }
  };

  const handleAdminCancel = async (appointmentId) => {
    if (!window.confirm("Cancel this appointment?")) {
      return;
    }

    setError("");
    setMessage("");
    setBusyApptId(appointmentId);
    try {
      await cancelAppointment(appointmentId, "Cancelled by admin");
      setMessage("Appointment cancelled.");
      await refreshData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not cancel appointment");
    } finally {
      setBusyApptId(null);
    }
  };

  const isUnavailable = Boolean(bookDoctorId) && quota === 0;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">
            Manage departments, doctors, patients, users, schedules, and
            appointments.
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

      {/* Directory & Management Tabs */}
      <section className="panel">
        <div className="tabs">
          <button
            type="button"
            className={activeTab === "doctors" ? "tab tab-active" : "tab"}
            onClick={() => setActiveTab("doctors")}
          >
            Doctors ({doctors.length})
          </button>
          <button
            type="button"
            className={activeTab === "patients" ? "tab tab-active" : "tab"}
            onClick={() => setActiveTab("patients")}
          >
            Patients ({patients.length})
          </button>
          <button
            type="button"
            className={activeTab === "schedules" ? "tab tab-active" : "tab"}
            onClick={() => setActiveTab("schedules")}
          >
            Schedules
          </button>
          <button
            type="button"
            className={
              activeTab === "specializations" ? "tab tab-active" : "tab"
            }
            onClick={() => setActiveTab("specializations")}
          >
            Specializations ({specializations.length})
          </button>
          <button
            type="button"
            className={activeTab === "users" ? "tab tab-active" : "tab"}
            onClick={() => setActiveTab("users")}
          >
            Users ({users.length})
          </button>
          <button
            type="button"
            className={activeTab === "appointments" ? "tab tab-active" : "tab"}
            onClick={() => setActiveTab("appointments")}
          >
            Appointments ({appointments.length})
          </button>
        </div>

        {/* Doctors Tab */}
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
                      <td>#{doc.doctorId}</td>
                      <td className="cell-strong">{doc.fullName}</td>
                      <td>
                        <span className="tag">
                          {doc.specialization?.name || "General"}
                        </span>
                      </td>
                      <td>{doc.qualification}</td>
                      <td>{doc.experienceYears} yrs</td>
                      <td>₹{doc.consultationFee}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {/* Patients Tab */}
        {activeTab === "patients" &&
          (patients.length === 0 ? (
            <p className="empty-state">No patients registered yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Full Name</th>
                    <th>DOB</th>
                    <th>Gender</th>
                    <th>Phone</th>
                    <th>Address</th>
                    <th>Emergency Contact</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((p) => (
                    <tr key={p.patientId}>
                      <td>#{p.patientId}</td>
                      <td className="cell-strong">{p.fullName}</td>
                      <td>{p.dateOfBirth}</td>
                      <td>{formatStatus(p.gender)}</td>
                      <td>{p.phone || "—"}</td>
                      <td>{p.address || "—"}</td>
                      <td>
                        {p.emergencyContactName || p.emergencyContactPhone
                          ? `${p.emergencyContactName || ""} ${
                              p.emergencyContactPhone || ""
                            }`.trim()
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {/* Schedules Tab */}
        {activeTab === "schedules" && <ScheduleManager doctors={doctors} />}

        {/* Specializations Tab */}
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
                      <td>#{spec.specializationId}</td>
                      <td className="cell-strong">{spec.name}</td>
                      <td>{spec.description || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {/* Users Tab */}
        {activeTab === "users" && (
          <div className="sub-section">
            <div className="sub-panel">
              <h3 className="sub-title">Create User Account</h3>
              <form onSubmit={handleCreateUser} className="inline-form">
                <div className="field">
                  <label htmlFor="usr-name">Username</label>
                  <input
                    id="usr-name"
                    name="username"
                    placeholder="Username"
                    value={userForm.username}
                    onChange={handleUserFormChange}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="usr-email">Email</label>
                  <input
                    id="usr-email"
                    name="email"
                    type="email"
                    placeholder="user@abchospital.org"
                    value={userForm.email}
                    onChange={handleUserFormChange}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="usr-pass">Password</label>
                  <input
                    id="usr-pass"
                    name="password"
                    type="password"
                    placeholder="Password"
                    value={userForm.password}
                    onChange={handleUserFormChange}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="usr-role">Role</label>
                  <select
                    id="usr-role"
                    name="role"
                    value={userForm.role}
                    onChange={handleUserFormChange}
                  >
                    <option value="ADMIN">ADMIN</option>
                    <option value="DOCTOR">DOCTOR</option>
                    <option value="PATIENT">PATIENT</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingUser}
                >
                  {submittingUser ? "Creating..." : "Create User"}
                </button>
              </form>
            </div>

            {users.length === 0 ? (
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
                      <th>Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const isBusy = busyUserId === u.userId;
                      const isSelf = u.userId === user.userId;
                      const isActive = u.accountStatus === "ACTIVE";

                      return (
                        <tr key={u.userId}>
                          <td>#{u.userId}</td>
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
                          <td>
                            <div className="action-row">
                              <select
                                className="select-sm"
                                value={selectedRoles[u.userId] || "ADMIN"}
                                onChange={(e) =>
                                  setSelectedRoles((prev) => ({
                                    ...prev,
                                    [u.userId]: e.target.value,
                                  }))
                                }
                              >
                                <option value="ADMIN">ADMIN</option>
                                <option value="DOCTOR">DOCTOR</option>
                                <option value="PATIENT">PATIENT</option>
                              </select>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={isBusy}
                                onClick={() => handleAddRole(u.userId)}
                              >
                                Add Role
                              </button>
                              {isActive && !isSelf && (
                                <button
                                  type="button"
                                  className="btn btn-danger-outline btn-sm"
                                  disabled={isBusy}
                                  onClick={() => handleDeactivateUser(u)}
                                >
                                  Deactivate
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Appointments Tab */}
        {activeTab === "appointments" && (
          <div className="sub-section">
            <div className="sub-panel">
              <h3 className="sub-title">Book Appointment for a Patient</h3>
              <form onSubmit={handleAdminBookAppointment} className="form-grid-2">
                <div className="field">
                  <label htmlFor="adm-book-patient">Patient</label>
                  <select
                    id="adm-book-patient"
                    value={bookPatientId}
                    onChange={(e) => setBookPatientId(e.target.value)}
                    required
                  >
                    <option value="">Select a patient</option>
                    {patients.map((p) => (
                      <option key={p.patientId} value={p.patientId}>
                        {p.fullName} (#{p.patientId})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="adm-book-doctor">Doctor</label>
                  <select
                    id="adm-book-doctor"
                    value={bookDoctorId}
                    onChange={(e) => {
                      setBookDoctorId(e.target.value);
                      setQuota(null);
                    }}
                    required
                  >
                    <option value="">Select a doctor</option>
                    {doctors.map((doc) => (
                      <option key={doc.doctorId} value={doc.doctorId}>
                        {doc.fullName} ({doc.specialization?.name || "General"})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="adm-book-date">Date</label>
                  <input
                    id="adm-book-date"
                    type="date"
                    min={today}
                    value={bookDate}
                    onChange={(e) => setBookDate(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="adm-book-reason">Reason</label>
                  <input
                    id="adm-book-reason"
                    type="text"
                    placeholder="Reason for visit"
                    value={bookReason}
                    onChange={(e) => setBookReason(e.target.value)}
                    required
                  />
                </div>

                {bookDoctorId && quota !== null && (
                  <div className="form-grid-full">
                    <div
                      className={
                        isUnavailable
                          ? "quota-note quota-note-empty"
                          : "quota-note"
                      }
                    >
                      <span>Daily Token Quota for selected date</span>
                      <strong>{isUnavailable ? "Unavailable" : quota}</strong>
                    </div>
                  </div>
                )}

                <div className="form-grid-full">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={booking || isUnavailable}
                  >
                    {booking
                      ? "Booking..."
                      : isUnavailable
                      ? "Doctor Unavailable"
                      : "Book Appointment"}
                  </button>
                </div>
              </form>
            </div>

            {appointments.length === 0 ? (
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
                      <th>Modify</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((appt) => {
                      const canModify =
                        appt.status === "PENDING" || appt.status === "CONFIRMED";
                      const isBusy = busyApptId === appt.appointmentId;

                      return (
                        <tr key={appt.appointmentId}>
                          <td className="cell-strong">#{appt.tokenNumber}</td>
                          <td>{appt.patient?.fullName || appt.patientId}</td>
                          <td>{appt.doctor?.fullName || appt.doctorId}</td>
                          <td>{appt.appointmentDate}</td>
                          <td>{appt.reason}</td>
                          <td>
                            <span
                              className={`badge badge-${(appt.status || "").toLowerCase()}`}
                            >
                              {formatStatus(appt.status)}
                            </span>
                            {appt.status === "CANCELLED" &&
                              appt.cancellationReason && (
                                <p className="small-note">
                                  {appt.cancellationReason}
                                </p>
                              )}
                          </td>
                          <td>
                            {canModify ? (
                              <div className="action-row">
                                <input
                                  type="date"
                                  className="date-input-sm"
                                  min={today}
                                  value={newDates[appt.appointmentId] || ""}
                                  onChange={(e) =>
                                    setNewDates((prev) => ({
                                      ...prev,
                                      [appt.appointmentId]: e.target.value,
                                    }))
                                  }
                                />
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleAdminReschedule(appt.appointmentId)
                                  }
                                >
                                  Reschedule
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-danger-outline btn-sm"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleAdminCancel(appt.appointmentId)
                                  }
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <span className="muted-dash">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
