import { Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

export const ProtectedRoute = ({ children, allowedRole }) => {
  const { user, hasRole } = useAuth();

  if (!user) {
    return <Navigate replace to="/login" />;
  }

  if (allowedRole && !hasRole(allowedRole)) {
    if (hasRole("ADMIN")) return <Navigate replace to="/admin" />;
    if (hasRole("DOCTOR")) return <Navigate replace to="/doctor" />;
    if (hasRole("PATIENT")) return <Navigate replace to="/patient" />;
    return <Navigate replace to="/doctors" />;
  }

  return children;
};
