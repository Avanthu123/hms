import { useCallback, useEffect, useState } from "react";
import {
  getAppointmentsByDoctor,
  getDoctorByUserId,
  updateAppointmentStatus,
} from "../api/hmsApi";
import { ScheduleManager } from "../components/ScheduleManager";
import { useAuth } from "../context/useAuth";
import { formatStatus, getTodayLocal } from "../utils/date";

export const DoctorDashboard = () => {
  const { user } = useAuth();
  const today = getTodayLocal();

  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [activeTab, setActiveTab] = useState("appointments");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);

  const fetchDoctorData = useCallback(async (userId) => {
    const docRes = await getDoctorByUserId(userId);
    const apptRes = await getAppointmentsByDoctor(docRes.data.doctorId);
    return { doctor: docRes.data, appointments: apptRes.data };
  }, []);

  const refreshAppointments = useCallback(async () => {
    try {
      const data = await fetchDoctorData(user.userId);
      setDoctor(data.doctor);
      setAppointments(data.appointments);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load doctor dashboard");
    }
  }, [fetchDoctorData, user.userId]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const data = await fetchDoctorData(user.userId);
        if (!cancelled) {
          setDoctor(data.doctor);
          setAppointments(data.appointments);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.error || "Failed to load doctor dashboard"
          );
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [fetchDoctorData, user.userId]);

  const handleStatusChange = async (appointmentId, newStatus) => {
    setError("");
    setMessage("");
    setBusyId(appointmentId);

    try {
      await updateAppointmentStatus(appointmentId, doctor.doctorId, newStatus);
      setMessage(`Appointment updated to ${formatStatus(newStatus)}.`);
      await refreshAppointments();
    } catch (err) {
      setError(err.response?.data?.error || "Could not update appointment status");
    } finally {
      setBusyId(null);
    }
  };

  const renderActions = (appt) => {
    const isBusy = busyId === appt.appointmentId;

    if (appt.status === "PENDING") {
      return (
        <div className="action-row">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={isBusy}
            onClick={() => handleStatusChange(appt.appointmentId, "CONFIRMED")}
          >
            Confirm
          </button>
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            disabled={isBusy}
            onClick={() => handleStatusChange(appt.appointmentId, "REJECTED")}
          >
            Reject
          </button>
        </div>
      );
    }

    if (appt.status === "CONFIRMED") {
      const isToday = appt.appointmentDate === today;
      const dateNote =
        appt.appointmentDate > today
          ? `Available on ${appt.appointmentDate}`
          : "Past date";

      return (
        <div>
          <div className="action-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={isBusy || !isToday}
              onClick={() =>
                handleStatusChange(appt.appointmentId, "IN_PROGRESS")
              }
            >
              Start
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={isBusy || !isToday}
              onClick={() =>
                handleStatusChange(appt.appointmentId, "COMPLETED")
              }
            >
              Complete
            </button>
          </div>
          {!isToday && <p className="small-note">{dateNote}</p>}
        </div>
      );
    }

    if (appt.status === "IN_PROGRESS") {
      const isToday = appt.appointmentDate === today;
      const dateNote =
        appt.appointmentDate > today
          ? `Available on ${appt.appointmentDate}`
          : "Past date";

      return (
        <div>
          <div className="action-row">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={isBusy || !isToday}
              onClick={() =>
                handleStatusChange(appt.appointmentId, "COMPLETED")
              }
            >
              Complete
            </button>
          </div>
          {!isToday && <p className="small-note">{dateNote}</p>}
        </div>
      );
    }

    return <span className="muted-dash">—</span>;
  };

  const filteredAppointments =
    statusFilter === "ALL"
      ? appointments
      : appointments.filter((appt) => appt.status === statusFilter);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctor Dashboard</h1>
          {doctor && (
            <p className="page-subtitle">
              <strong>{doctor.fullName}</strong> — {doctor.specialization?.name}
            </p>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="panel">
        <div className="tabs">
          <button
            type="button"
            className={activeTab === "appointments" ? "tab tab-active" : "tab"}
            onClick={() => setActiveTab("appointments")}
          >
            My Appointments ({appointments.length})
          </button>
          <button
            type="button"
            className={activeTab === "schedule" ? "tab tab-active" : "tab"}
            onClick={() => setActiveTab("schedule")}
          >
            My Schedule & Leave
          </button>
        </div>

        {activeTab === "appointments" && (
          <div className="sub-section">
            <div className="filter-row">
              <label htmlFor="doc-status-filter">Filter by status:</label>
              <select
                id="doc-status-filter"
                className="select-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All</option>
                <option value="PENDING">Pending</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="REJECTED">Rejected</option>
                <option value="NO_SHOW">No Show</option>
              </select>
            </div>

            {filteredAppointments.length === 0 ? (
              <p className="empty-state">No appointments match this view.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Token #</th>
                      <th>Patient</th>
                      <th>Date</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAppointments.map((appt) => (
                      <tr key={appt.appointmentId}>
                        <td className="cell-strong">#{appt.tokenNumber}</td>
                        <td>{appt.patient?.fullName || appt.patientId}</td>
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
                        <td>{renderActions(appt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "schedule" &&
          (doctor ? (
            <ScheduleManager fixedDoctorId={doctor.doctorId} />
          ) : (
            <p className="empty-state">Loading schedule...</p>
          ))}
      </section>
    </div>
  );
};
