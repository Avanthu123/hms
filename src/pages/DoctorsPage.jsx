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
          <article key={doctor.doctorId} className="doctor-card">
            <div className="doctor-card-top">
              <span className="tag">
                {doctor.specialization?.name || "General"}
              </span>
              <h2 className="doctor-name">{doctor.fullName}</h2>
            </div>

            <dl className="doctor-details">
              <div>
                <dt>Qualification</dt>
                <dd>{doctor.qualification}</dd>
              </div>
              <div>
                <dt>Experience</dt>
                <dd className="num">{doctor.experienceYears} years</dd>
              </div>
              <div>
                <dt>Fee</dt>
                <dd className="num fee-value">₹{doctor.consultationFee}</dd>
              </div>
            </dl>

            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={() => navigate(`/doctors/${doctor.doctorId}`)}
            >
              View & Book Appointment
            </button>
          </article>
        ))}
      </div>
    </div>
  );
};
