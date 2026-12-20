const BLOCKING_STATUSES = ["PENDING", "CONFIRMED", "IN_PROGRESS"];

export const countBookedAppointments = (appointments, doctorId, date) => {
  if (!Array.isArray(appointments) || !doctorId || !date) {
    return 0;
  }

  return appointments.filter((appt) => {
    const apptDoctorId = appt.doctor?.doctorId ?? appt.doctorId;
    return (
      String(apptDoctorId) === String(doctorId) &&
      appt.appointmentDate === date &&
      BLOCKING_STATUSES.includes(appt.status)
    );
  }).length;
};
