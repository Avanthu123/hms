import { useCallback, useEffect, useState } from "react";
import {
  addDoctorSchedule,
  addDoctorScheduleException,
  deactivateDoctorSchedule,
  getDoctorScheduleExceptions,
  getDoctorSchedules,
} from "../api/hmsApi";
import { formatStatus, getTodayLocal } from "../utils/date";

const DAYS_OF_WEEK = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

export const ScheduleManager = ({ doctors = [], fixedDoctorId = null }) => {
  const today = getTodayLocal();

  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const activeDoctorId = fixedDoctorId ? String(fixedDoctorId) : selectedDoctorId;
  const [schedules, setSchedules] = useState([]);
  const [exceptions, setExceptions] = useState([]);

  // Add weekly schedule form
  const [dayOfWeek, setDayOfWeek] = useState("MONDAY");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [maxAppointments, setMaxAppointments] = useState("15");

  // Add schedule exception form
  const [exceptionDate, setExceptionDate] = useState(today);
  const [exceptionType, setExceptionType] = useState("UNAVAILABLE");
  const [overrideCapacity, setOverrideCapacity] = useState("");
  const [exceptionReason, setExceptionReason] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [savingException, setSavingException] = useState(false);
  const [busyScheduleId, setBusyScheduleId] = useState(null);

  const fetchDoctorSchedules = useCallback(async (doctorId) => {
    const [schedRes, excRes] = await Promise.all([
      getDoctorSchedules(doctorId),
      getDoctorScheduleExceptions(doctorId),
    ]);
    return { schedules: schedRes.data, exceptions: excRes.data };
  }, []);

  const refreshSchedules = useCallback(
    async (doctorId) => {
      try {
        const data = await fetchDoctorSchedules(doctorId);
        setSchedules(data.schedules);
        setExceptions(data.exceptions);
      } catch (err) {
        setError(err.response?.data?.error || "Failed to load schedules");
      }
    },
    [fetchDoctorSchedules]
  );

  useEffect(() => {
    if (!activeDoctorId) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const data = await fetchDoctorSchedules(activeDoctorId);
        if (!cancelled) {
          setSchedules(data.schedules);
          setExceptions(data.exceptions);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || "Failed to load schedules");
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [fetchDoctorSchedules, activeDoctorId]);

  const handleDoctorSelect = (e) => {
    setSelectedDoctorId(e.target.value);
    setSchedules([]);
    setExceptions([]);
    setError("");
    setMessage("");
  };

  const handleAddSchedule = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSavingSchedule(true);

    try {
      await addDoctorSchedule(activeDoctorId, {
        dayOfWeek,
        startTime,
        endTime,
        maxAppointments: Number(maxAppointments),
      });
      setMessage(`Schedule added for ${dayOfWeek}.`);
      await refreshSchedules(activeDoctorId);
    } catch (err) {
      setError(err.response?.data?.error || "Could not add schedule");
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleDeactivate = async (scheduleId) => {
    if (!window.confirm("Deactivate this schedule slot?")) {
      return;
    }

    setError("");
    setMessage("");
    setBusyScheduleId(scheduleId);

    try {
      await deactivateDoctorSchedule(scheduleId, activeDoctorId);
      setMessage("Schedule slot deactivated.");
      await refreshSchedules(activeDoctorId);
    } catch (err) {
      setError(err.response?.data?.error || "Could not deactivate schedule");
    } finally {
      setBusyScheduleId(null);
    }
  };

  const handleAddException = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSavingException(true);

    try {
      await addDoctorScheduleException(activeDoctorId, {
        exceptionDate,
        exceptionType,
        overrideCapacity:
          exceptionType === "AVAILABLE_OVERRIDE"
            ? Number(overrideCapacity)
            : null,
        reason: exceptionReason.trim(),
      });
      setMessage(`Schedule exception added for ${exceptionDate}.`);
      setExceptionReason("");
      setOverrideCapacity("");
      await refreshSchedules(activeDoctorId);
    } catch (err) {
      setError(err.response?.data?.error || "Could not add exception");
    } finally {
      setSavingException(false);
    }
  };

  return (
    <div className="sub-section">
      {!fixedDoctorId && (
        <div className="field doctor-picker">
          <label htmlFor="sched-doctor">Select Doctor</label>
          <select
            id="sched-doctor"
            value={selectedDoctorId}
            onChange={handleDoctorSelect}
          >
            <option value="">Choose a doctor to manage schedule</option>
            {doctors.map((doc) => (
              <option key={doc.doctorId} value={doc.doctorId}>
                {doc.fullName} ({doc.specialization?.name || "General"})
              </option>
            ))}
          </select>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {!activeDoctorId ? (
        <p className="empty-state">
          Pick a doctor above to view, add, or deactivate weekly schedules and
          date exceptions.
        </p>
      ) : (
        <>
          {/* Add Weekly Schedule */}
          <div className="sub-panel">
            <h3 className="sub-title">Add Weekly Schedule Slot</h3>
            <form onSubmit={handleAddSchedule} className="inline-form">
              <div className="field">
                <label htmlFor="sched-day">Day</label>
                <select
                  id="sched-day"
                  value={dayOfWeek}
                  onChange={(e) => setDayOfWeek(e.target.value)}
                >
                  {DAYS_OF_WEEK.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="sched-start">Start Time</label>
                <input
                  id="sched-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="sched-end">End Time</label>
                <input
                  id="sched-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="sched-max">Max Appointments</label>
                <input
                  id="sched-max"
                  type="number"
                  min="1"
                  value={maxAppointments}
                  onChange={(e) => setMaxAppointments(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingSchedule}
              >
                {savingSchedule ? "Saving..." : "Add Schedule"}
              </button>
            </form>
          </div>

          {/* Weekly Schedule Table */}
          <div className="sub-panel">
            <h3 className="sub-title">Weekly Schedule</h3>
            {schedules.length === 0 ? (
              <p className="empty-state">No schedules added for this doctor.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Day</th>
                      <th>Start Time</th>
                      <th>End Time</th>
                      <th>Max Appointments</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedules.map((s) => (
                      <tr key={s.scheduleId}>
                        <td className="cell-strong">{s.dayOfWeek}</td>
                        <td>{s.startTime}</td>
                        <td>{s.endTime}</td>
                        <td>{s.maxAppointments}</td>
                        <td>
                          <span
                            className={
                              s.active
                                ? "badge badge-active"
                                : "badge badge-inactive"
                            }
                          >
                            {s.active ? "ACTIVE" : "INACTIVE"}
                          </span>
                        </td>
                        <td>
                          {s.active ? (
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              disabled={busyScheduleId === s.scheduleId}
                              onClick={() => handleDeactivate(s.scheduleId)}
                            >
                              Deactivate
                            </button>
                          ) : (
                            <span className="muted-dash">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Add Schedule Exception */}
          <div className="sub-panel">
            <h3 className="sub-title">Add Date Exception (Leave / Half-Day / Override)</h3>
            <form onSubmit={handleAddException} className="form-grid-2">
              <div className="field">
                <label htmlFor="exc-date">Date</label>
                <input
                  id="exc-date"
                  type="date"
                  min={today}
                  value={exceptionDate}
                  onChange={(e) => setExceptionDate(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="exc-type">Exception Type</label>
                <select
                  id="exc-type"
                  value={exceptionType}
                  onChange={(e) => setExceptionType(e.target.value)}
                >
                  <option value="UNAVAILABLE">Unavailable (Full Leave)</option>
                  <option value="HALF_DAY">Half Day</option>
                  <option value="AVAILABLE_OVERRIDE">Available Override</option>
                </select>
              </div>
              {exceptionType === "AVAILABLE_OVERRIDE" && (
                <div className="field">
                  <label htmlFor="exc-cap">Override Capacity</label>
                  <input
                    id="exc-cap"
                    type="number"
                    min="1"
                    placeholder="Max appointments for this date"
                    value={overrideCapacity}
                    onChange={(e) => setOverrideCapacity(e.target.value)}
                    required
                  />
                </div>
              )}
              <div className="field">
                <label htmlFor="exc-reason">Reason</label>
                <input
                  id="exc-reason"
                  type="text"
                  placeholder="e.g. Conference, personal leave"
                  value={exceptionReason}
                  onChange={(e) => setExceptionReason(e.target.value)}
                />
              </div>
              <div className="form-grid-full">
                <button
                  type="submit"
                  className="btn btn-secondary"
                  disabled={savingException}
                >
                  {savingException ? "Saving..." : "Add Exception"}
                </button>
              </div>
            </form>
          </div>

          {/* Schedule Exceptions Table */}
          <div className="sub-panel">
            <h3 className="sub-title">Schedule Exceptions</h3>
            {exceptions.length === 0 ? (
              <p className="empty-state">No exceptions added yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Override Capacity</th>
                      <th>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exceptions.map((ex) => (
                      <tr key={ex.exceptionId}>
                        <td className="cell-strong">{ex.exceptionDate}</td>
                        <td>
                          <span className="tag">
                            {formatStatus(ex.exceptionType)}
                          </span>
                        </td>
                        <td>
                          {ex.overrideCapacity !== null
                            ? ex.overrideCapacity
                            : "—"}
                        </td>
                        <td>{ex.reason || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
