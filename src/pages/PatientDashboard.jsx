import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  cancelAppointment,
  getAppointmentsByPatient,
  getPatientByUserId,
  rescheduleAppointment,
} from "../api/hmsApi";
import { useAuth } from "../context/useAuth";
import { formatStatus, getTodayLocal } from "../utils/date";

export const PatientDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const today = getTodayLocal();

  const [appointments, setAppointments] = useState([]);
  const [newDates, setNewDates] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);

  const fetchAppointments = useCallback(async (userId) => {
    const patientRes = await getPatientByUserId(userId);
    const patientId = patientRes.data.patientId;
    const res = await getAppointmentsByPatient(patientId);
    return res.data;
  }, []);

  const refreshAppointments = useCallback(async () => {
    try {
      const data = await fetchAppointments(user.userId);
      setAppointments(data);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load appointments");
    }
  }, [fetchAppointments, user.userId]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const data = await fetchAppointments(user.userId);
        if (!cancelled) {
          setAppointments(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || "Failed to load appointments");
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [fetchAppointments, user.userId]);

  const handleCancel = async (appointmentId) => {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) {
      return;
    }

    setError("");
    setMessage("");
    setBusyId(appointmentId);
    try {
      await cancelAppointment(appointmentId, "Cancelled by patient");
      setMessage("Appointment cancelled.");
      await refreshAppointments();
    } catch (err) {
      setError(err.response?.data?.error || "Could not cancel appointment");
    } finally {
      setBusyId(null);
    }
  };

  const handleReschedule = async (appointmentId) => {
    const newDate = newDates[appointmentId];
    if (!newDate) {
      setError("Please select a new date first.");
      return;
    }

    setError("");
    setMessage("");
    setBusyId(appointmentId);
    try {
      await rescheduleAppointment(appointmentId, newDate);
      setMessage("Appointment rescheduled!");
      setNewDates((prev) => {
        const next = { ...prev };
        delete next[appointmentId];
        return next;
      });
      await refreshAppointments();
    } catch (err) {
      setError(err.response?.data?.error || "Could not reschedule appointment");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Patient Dashboard</h1>
          <p className="page-subtitle">
            View your tokens, reschedule visits, or book a new appointment.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate("/doctors")}
        >
          + Book New Appointment
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">My Appointments</h2>
        </div>
        {appointments.length === 0 ? (
          <p className="empty-state">You have no appointments yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Token #</th>
                  <th>Doctor</th>
                  <th>Date</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => {
                  const canModify =
                    appt.status === "PENDING" || appt.status === "CONFIRMED";
                  const isBusy = busyId === appt.appointmentId;

                  return (
                    <tr key={appt.appointmentId}>
                      <td className="num cell-strong">#{appt.tokenNumber}</td>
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
                              onClick={() => handleReschedule(appt.appointmentId)}
                            >
                              Reschedule
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              disabled={isBusy}
                              onClick={() => handleCancel(appt.appointmentId)}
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
      </section>
    </div>
  );
};
