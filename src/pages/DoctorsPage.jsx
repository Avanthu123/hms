import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllDoctors } from "../api/hmsApi";

export const DoctorsPage = () => {
  const [doctors, setDoctors] = useState([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const response = await getAllDoctors();
        setDoctors(response.data);
      } catch (err) {
        setError(err.response?.data?.error || "Failed to load doctors");
      }
    };

    fetchDoctors();
  }, []);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Available Doctors</h1>
          <p className="page-subtitle">
            Browse specialists and reserve an appointment token online.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {doctors.length === 0 && !error && (
        <div className="panel empty-state">No doctors found yet.</div>
      )}

      <div className="doctors-grid">
        {doctors.map((doctor) => (
          <div key={doctor.doctorId} className="doctor-card">
            <div className="doctor-card-top">
              <span className="tag">
                {doctor.specialization?.name || "General"}
              </span>
              <h2 className="doctor-name">{doctor.fullName}</h2>
            </div>

            <div className="doctor-details">
              <div className="doctor-row">
                <span className="detail-label">Qualification</span>
                <span className="detail-value">{doctor.qualification}</span>
              </div>
              <div className="doctor-row">
                <span className="detail-label">Experience</span>
                <span className="detail-value">{doctor.experienceYears} years</span>
              </div>
              <div className="doctor-row">
                <span className="detail-label">Fee</span>
                <span className="detail-value fee-value">
                  ₹{doctor.consultationFee}
                </span>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={() => navigate(`/doctors/${doctor.doctorId}`)}
            >
              View & Book Appointment
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
