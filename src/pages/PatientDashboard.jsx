import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  bookAppointment,
  cancelAppointment,
  getAllDoctors,
  getAppointmentsByDoctor,
  getAppointmentsByPatient,
  getDoctorQuota,
  getPatientByUserId,
  rescheduleAppointment,
} from "../api/hmsApi";
import { useAuth } from "../context/useAuth";
import { formatStatus, getTodayLocal } from "../utils/date";
import { countBookedAppointments } from "../utils/quota";

export const PatientDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const today = getTodayLocal();

  const [patientId, setPatientId] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);

  // Book appointment form state
  const [showBookForm, setShowBookForm] = useState(false);
  const [bookDoctorId, setBookDoctorId] = useState("");
  const [bookDate, setBookDate] = useState(today);
  const [bookReason, setBookReason] = useState("");
  const [quota, setQuota] = useState(null);
  const [booking, setBooking] = useState(false);

  // Reschedule & cancel state
  const [newDates, setNewDates] = useState({});
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchPatientAppointments = useCallback(async (userId) => {
    const patientRes = await getPatientByUserId(userId);
    const id = patientRes.data.patientId;
    const apptRes = await getAppointmentsByPatient(id);
    return { patientId: id, appointments: apptRes.data };
  }, []);

  const refreshAppointments = useCallback(async () => {
    try {
      const data = await fetchPatientAppointments(user.userId);
      setPatientId(data.patientId);
      setAppointments(data.appointments);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load appointments");
    }
  }, [fetchPatientAppointments, user.userId]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [data, docRes] = await Promise.all([
          fetchPatientAppointments(user.userId),
          getAllDoctors(),
        ]);
        if (!cancelled) {
          setPatientId(data.patientId);
          setAppointments(data.appointments);
          setDoctors(docRes.data);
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
  }, [fetchPatientAppointments, user.userId]);

  // Load remaining quota whenever doctor or date changes in the booking form
  useEffect(() => {
    if (!showBookForm || !bookDoctorId || !bookDate) {
      return;
    }

    let cancelled = false;

    const loadQuota = async () => {
      try {
        const [quotaRes, apptRes] = await Promise.all([
          getDoctorQuota(bookDoctorId, bookDate),
          getAppointmentsByDoctor(bookDoctorId),
        ]);
        if (!cancelled) {
          const allowed = quotaRes.data;
          const booked = countBookedAppointments(
            apptRes.data,
            bookDoctorId,
            bookDate
          );
          setQuota({ allowed, remaining: Math.max(0, allowed - booked) });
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
  }, [showBookForm, bookDoctorId, bookDate]);

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!patientId) {
      setError("Patient profile not loaded yet. Please try again.");
      return;
    }

    setBooking(true);
    try {
      const res = await bookAppointment({
        patientId,
        doctorId: Number(bookDoctorId),
        bookedByUserId: user.userId,
        appointmentDate: bookDate,
        reason: bookReason.trim(),
      });
      setMessage(
        `Appointment booked! Token #${res.data.tokenNumber} for ${res.data.appointmentDate}`
      );
      setBookReason("");
      setShowBookForm(false);
      setBookDoctorId("");
      setQuota(null);
      await refreshAppointments();
    } catch (err) {
      setError(err.response?.data?.error || "Could not book appointment");
    } finally {
      setBooking(false);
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
      const res = await rescheduleAppointment(appointmentId, newDate);
      setMessage(
        `Appointment rescheduled to ${res.data.appointmentDate} (Token #${res.data.tokenNumber}).`
      );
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

  const handleStartCancel = (appointmentId) => {
    setError("");
    setMessage("");
    setCancellingId(appointmentId);
    setCancelReason("");
  };

  const handleConfirmCancel = async (appointmentId) => {
    setError("");
    setMessage("");
    setBusyId(appointmentId);

    const reasonToSend = cancelReason.trim() || "Cancelled by patient";
    try {
      await cancelAppointment(appointmentId, reasonToSend);
      setMessage("Appointment cancelled.");
      setCancellingId(null);
      setCancelReason("");
      await refreshAppointments();
    } catch (err) {
      setError(err.response?.data?.error || "Could not cancel appointment");
    } finally {
      setBusyId(null);
    }
  };

  const isUnavailable =
    Boolean(bookDoctorId) && quota !== null && quota.allowed === 0;
  const isFull =
    Boolean(bookDoctorId) &&
    quota !== null &&
    quota.allowed > 0 &&
    quota.remaining === 0;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Patient Dashboard</h1>
          <p className="page-subtitle">
            Book a new visit, reschedule dates, or cancel upcoming appointments.
          </p>
        </div>
        <div className="action-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate("/doctors")}
          >
            Browse Doctors
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setShowBookForm(!showBookForm);
              setQuota(null);
              setError("");
              setMessage("");
            }}
          >
            {showBookForm ? "Close Form" : "+ Book Appointment"}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {showBookForm && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Book New Appointment</h2>
            <p className="panel-subtitle">
              Select a doctor, choose a date, and describe your reason for
              visiting.
            </p>
          </div>

          <form onSubmit={handleBookAppointment} className="form-grid-2">
            <div className="field">
              <label htmlFor="pt-book-doctor">Doctor</label>
              <select
                id="pt-book-doctor"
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
                    {doc.fullName} ({doc.specialization?.name || "General"}) — ₹
                    {doc.consultationFee}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="pt-book-date">Appointment Date</label>
              <input
                id="pt-book-date"
                type="date"
                min={today}
                value={bookDate}
                onChange={(e) => setBookDate(e.target.value)}
                required
              />
            </div>

            {bookDoctorId && quota !== null && (
              <div className="form-grid-full">
                <div
                  className={
                    isUnavailable || isFull
                      ? "quota-note quota-note-empty"
                      : "quota-note"
                  }
                >
                  <span>Remaining Tokens for selected date</span>
                  <strong>
                    {isUnavailable
                      ? "Unavailable"
                      : isFull
                      ? `0 / ${quota.allowed} (Full)`
                      : `${quota.remaining} / ${quota.allowed}`}
                  </strong>
                </div>
              </div>
            )}

            <div className="field form-grid-full">
              <label htmlFor="pt-book-reason">Reason for visit</label>
              <input
                id="pt-book-reason"
                type="text"
                placeholder="e.g. Fever, check-up, follow-up"
                value={bookReason}
                onChange={(e) => setBookReason(e.target.value)}
                required
              />
            </div>

            <div className="form-grid-full">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={booking || isUnavailable || isFull}
              >
                {booking
                  ? "Booking..."
                  : isUnavailable
                  ? "Doctor Unavailable"
                  : isFull
                  ? "No Tokens Left"
                  : "Confirm Booking"}
              </button>
            </div>
          </form>
        </section>
      )}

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
                  <th>Modify</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => {
                  const canModify =
                    appt.status === "PENDING" || appt.status === "CONFIRMED";
                  const isBusy = busyId === appt.appointmentId;
                  const isCancelling = cancellingId === appt.appointmentId;

                  return (
                    <tr key={appt.appointmentId}>
                      <td className="cell-strong">#{appt.tokenNumber}</td>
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
                          isCancelling ? (
                            <div className="action-row">
                              <input
                                type="text"
                                className="reason-input-sm"
                                placeholder="Reason (optional)"
                                value={cancelReason}
                                onChange={(e) => setCancelReason(e.target.value)}
                              />
                              <button
                                type="button"
                                className="btn btn-danger-outline btn-sm"
                                disabled={isBusy}
                                onClick={() =>
                                  handleConfirmCancel(appt.appointmentId)
                                }
                              >
                                Confirm Cancel
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                disabled={isBusy}
                                onClick={() => {
                                  setCancellingId(null);
                                  setCancelReason("");
                                }}
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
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
                                  handleReschedule(appt.appointmentId)
                                }
                              >
                                Reschedule
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger-outline btn-sm"
                                disabled={isBusy}
                                onClick={() =>
                                  handleStartCancel(appt.appointmentId)
                                }
                              >
                                Cancel
                              </button>
                            </div>
                          )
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
