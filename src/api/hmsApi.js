import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api",
  headers: {
    "Content-Type": "application/json",
  },
});

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

// Attach JWT token to every request after login
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("hms_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-logout on 401 responses for expired/invalid tokens
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";
    const isAuthRequest = requestUrl.includes("/auth/login");

    if (status === 401 && !isAuthRequest) {
      localStorage.removeItem("hms_token");
      localStorage.removeItem("hms_user");
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }
    return Promise.reject(error);
  }
);

export const loginUser = (credentials) => api.post("/auth/login", credentials);
export const registerPatient = (data) => api.post("/auth/register-patient", data);

export const createDoctor = (data) => api.post("/doctors", data);

export const getAllDoctors = () => api.get("/doctors");
export const getDoctorById = (doctorId) => api.get(`/doctors/${doctorId}`);
export const getDoctorByUserId = (userId) => api.get(`/doctors/by-user/${userId}`);
export const getAllSpecializations = () => api.get("/specializations");
export const addSpecialization = (name, description) =>
  api.post("/specializations", null, { params: { name, description } });

export const getAllPatients = () => api.get("/patients");
export const getPatientByUserId = (userId) => api.get(`/patients/by-user/${userId}`);
export const getAllUsers = () => api.get("/users");
export const createUser = (username, email, password, role) =>
  api.post("/users", null, { params: { username, email, password, role } });
export const addUserRole = (userId, role) =>
  api.put(`/users/${userId}/roles`, null, { params: { role } });
export const deactivateUser = (userId) =>
  api.put(`/users/${userId}/deactivate`);

export const getDoctorSchedules = (doctorId) => api.get(`/schedules/doctor/${doctorId}`);
export const addDoctorSchedule = (doctorId, data) =>
  api.post(`/schedules/doctor/${doctorId}`, data);
export const deactivateDoctorSchedule = (scheduleId, doctorId) =>
  api.put(`/schedules/${scheduleId}/deactivate`, null, {
    params: { doctorId },
  });
export const getDoctorScheduleExceptions = (doctorId) =>
  api.get(`/schedules/doctor/${doctorId}/exceptions`);
export const addDoctorScheduleException = (doctorId, data) =>
  api.post(`/schedules/doctor/${doctorId}/exceptions`, data);

export const getAllAppointments = () => api.get("/appointments");
export const getAppointmentsByPatient = (patientId) =>
  api.get(`/appointments/patient/${patientId}`);
export const getAppointmentsByDoctor = (doctorId) =>
  api.get(`/appointments/doctor/${doctorId}`);
export const getDoctorQuota = (doctorId, date) =>
  api.get(`/appointments/doctor/${doctorId}/quota`, { params: { date } });
export const bookAppointment = (data) => api.post("/appointments", data);
export const cancelAppointment = (appointmentId, reason) =>
  api.put(`/appointments/${appointmentId}/cancel`, null, { params: { reason } });
export const rescheduleAppointment = (appointmentId, newDate) =>
  api.put(`/appointments/${appointmentId}/reschedule`, null, { params: { newDate } });
export const updateAppointmentStatus = (appointmentId, doctorId, status) =>
  api.put(`/appointments/${appointmentId}/status`, null, {
    params: { doctorId, status },
  });

export default api;
