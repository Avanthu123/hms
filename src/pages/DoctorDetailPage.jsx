import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  bookAppointment,
  getAppointmentsByDoctor,
  getDoctorById,
  getDoctorQuota,
  getDoctorSchedules,
  getPatientByUserId,
} from "../api/hmsApi";
import { useAuth } from "../context/useAuth";
import { getTodayLocal } from "../utils/date";
import { countBookedAppointments } from "../utils/quota";

export const DoctorDetailPage = () => {
  const { doctorId } = useParams();
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();

  const today = getTodayLocal();

  const [doctor, setDoctor] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [selectedDate, setSelectedDate] = useState(today);
  const [quota, setQuota] = useState(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Load doctor details (and active schedules if logged in)
  useEffect(() => {
    let cancelled = false;

    const fetchDoctorInfo = async () => {
      try {
        const docRes = await getDoctorById(doctorId);
        if (cancelled) return;
        setDoctor(docRes.data);

        if (user) {
          const schedRes = await getDoctorSchedules(doctorId);
          if (cancelled) return;
          const activeSchedules = Array.isArray(schedRes.data)
            ? schedRes.data.filter((s) => s.active !== false)
            : [];
          setSchedules(activeSchedules);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || "Failed to load doctor details");
        }
      }
    };

    fetchDoctorInfo();
    return () => {
      cancelled = true;
    };
  }, [doctorId, user]);

  // Fetch daily allowed quota and active bookings whenever doctorId or selectedDate changes
  useEffect(() => {
    if (!user || !selectedDate) return;

    let cancelled = false;

    const fetchQuota = async () => {
      try {
        const [quotaRes, apptRes] = await Promise.all([
          getDoctorQuota(doctorId, selectedDate),
          getAppointmentsByDoctor(doctorId),
        ]);
        if (!cancelled) {
          const allowed = quotaRes.data;
          const booked = countBookedAppointments(
            apptRes.data,
            doctorId,
            selectedDate
          );
          setQuota({ allowed, remaining: Math.max(0, allowed - booked) });
        }
      } catch {
        if (!cancelled) {
          setQuota(null);
        }
      }
    };

    fetchQuota();
    return () => {
      cancelled = true;
    };
  }, [doctorId, selectedDate, user]);

  const handleBook = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const patientRes = await getPatientByUserId(user.userId);
      const patientId = patientRes.data.patientId;

      const bookingData = {
        patientId,
        doctorId: Number(doctorId),
        appointmentDate: selectedDate,
        reason: reason.trim(),
        bookedByUserId: user.userId,
      };

      const res = await bookAppointment(bookingData);
      setMessage(
        `Appointment booked! Token #${res.data.tokenNumber} for ${res.data.appointmentDate}`
      );
      setReason("");

      const [updatedQuotaRes, updatedApptRes] = await Promise.all([
        getDoctorQuota(doctorId, selectedDate),
        getAppointmentsByDoctor(doctorId),
      ]);
      const allowed = updatedQuotaRes.data;
      const booked = countBookedAppointments(
        updatedApptRes.data,
        doctorId,
        selectedDate
      );
      setQuota({ allowed, remaining: Math.max(0, allowed - booked) });
    } catch (err) {
      setError(err.response?.data?.error || "Could not book appointment");
    } finally {
      setSubmitting(false);
    }
  };

  if (!doctor) {
    return (
      <div className="page">
        <p className={error ? "alert alert-error" : "empty-state"}>
          {error || "Loading doctor..."}
        </p>
      </div>
    );
  }

  const isUnavailable = quota !== null && quota.allowed === 0;
  const isFull = quota !== null && quota.allowed > 0 && quota.remaining === 0;

  return (
    <div className="page">
      <button
        type="button"
        className="back-link"
        onClick={() => navigate("/doctors")}
      >
        ← Back to Doctors
      </button>

      {error && !hasRole("PATIENT") && (
        <div className="alert alert-error">{error}</div>
      )}

      <div className="detail-layout">
        <div className="detail-main">
          <section className="panel">
            <span className="tag">
              {doctor.specialization?.name || "General"}
            </span>
            <h1 className="detail-name">{doctor.fullName}</h1>

            <div className="meta-grid">
              <div className="meta-item">
                <p className="meta-label">Qualification</p>
                <p className="meta-value">{doctor.qualification}</p>
              </div>
              <div className="meta-item">
                <p className="meta-label">Experience</p>
                <p className="meta-value">{doctor.experienceYears} years</p>
              </div>
              <div className="meta-item">
                <p className="meta-label">Consultation Fee</p>
                <p className="meta-value">₹{doctor.consultationFee}</p>
              </div>
            </div>
          </section>

          {user && (
            <section className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Weekly Schedule</h2>
              </div>
              {schedules.length === 0 ? (
                <p className="empty-state">No schedule listed.</p>
              ) : (
                <ul className="schedule-list">
                  {schedules.map((s) => (
                    <li key={s.scheduleId} className="schedule-item">
                      <span className="schedule-day">{s.dayOfWeek}</span>
                      <span className="schedule-time">
                        {s.startTime} – {s.endTime}
                      </span>
                      <span className="schedule-quota">
                        Daily Quota: {s.maxAppointments}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        <div className="detail-side">
          {!user ? (
            <section className="panel callout-panel">
              <h2 className="panel-title">Ready to book?</h2>
              <p className="muted-copy">
                Please log in as a patient to view schedules and book a token.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={() => navigate("/login")}
              >
                Go to Login
              </button>
            </section>
          ) : (
            hasRole("PATIENT") && (
              <section className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">Book a Token</h2>
                  <p className="panel-subtitle">
                    Choose a preferred date and share your reason for visiting.
                  </p>
                </div>

                {error && <div className="alert alert-error">{error}</div>}
                {message && <div className="alert alert-success">{message}</div>}

                <form onSubmit={handleBook} className="stack-form">
                  <div className="field">
                    <label htmlFor="booking-date">Select Date</label>
                    <input
                      id="booking-date"
                      type="date"
                      value={selectedDate}
                      min={today}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      required
                    />
                  </div>

                  {quota !== null && (
                    <div
                      className={
                        isUnavailable || isFull
                          ? "quota-note quota-note-empty"
                          : "quota-note"
                      }
                    >
                      <span>Remaining Tokens</span>
                      <strong>
                        {isUnavailable
                          ? "Unavailable"
                          : isFull
                          ? `0 / ${quota.allowed} (Full)`
                          : `${quota.remaining} / ${quota.allowed}`}
                      </strong>
                    </div>
                  )}

                  <div className="field">
                    <label htmlFor="booking-reason">Reason for visit</label>
                    <input
                      id="booking-reason"
                      type="text"
                      placeholder="e.g. Routine check-up, follow-up"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={submitting || isUnavailable || isFull}
                  >
                    {submitting
                      ? "Booking..."
                      : isUnavailable
                      ? "Doctor Unavailable"
                      : isFull
                      ? "No Tokens Left"
                      : "Book Appointment"}
                  </button>
                </form>
              </section>
            )
          )}
        </div>
      </div>
    </div>
  );
};
