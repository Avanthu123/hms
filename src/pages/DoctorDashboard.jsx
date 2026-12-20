import { useCallback, useEffect, useState } from "react";
import {
  getAppointmentsByDoctor,
  getDoctorByUserId,
  updateAppointmentStatus,
} from "../api/hmsApi";
import { useAuth } from "../context/useAuth";
import { formatStatus } from "../utils/date";

export const DoctorDashboard = () => {
  const { user } = useAuth();

  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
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
      return (
        <div className="action-row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={isBusy}
            onClick={() => handleStatusChange(appt.appointmentId, "IN_PROGRESS")}
          >
            Start
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={isBusy}
            onClick={() => handleStatusChange(appt.appointmentId, "COMPLETED")}
          >
            Complete
          </button>
        </div>
      );
    }

    if (appt.status === "IN_PROGRESS") {
      return (
        <div className="action-row">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={isBusy}
            onClick={() => handleStatusChange(appt.appointmentId, "COMPLETED")}
          >
            Complete
          </button>
        </div>
      );
    }

    return <span className="muted-dash">—</span>;
  };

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
        <div className="panel-header">
          <h2 className="panel-title">My Appointments</h2>
        </div>
        {appointments.length === 0 ? (
          <p className="empty-state">No appointments scheduled yet.</p>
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
                {appointments.map((appt) => (
                  <tr key={appt.appointmentId}>
                    <td className="num cell-strong">#{appt.tokenNumber}</td>
                    <td>{appt.patient?.fullName || appt.patientId}</td>
                    <td className="num">{appt.appointmentDate}</td>
                    <td>{appt.reason}</td>
                    <td>
                      <span
                        className={`badge badge-${(appt.status || "").toLowerCase()}`}
                      >
                        {formatStatus(appt.status)}
                      </span>
                    </td>
                    <td>{renderActions(appt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
