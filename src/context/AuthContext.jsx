import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { setUnauthorizedHandler } from "../api/hmsApi";
import { AuthContext } from "./authContext";

const readStoredUser = () => {
  const saved = localStorage.getItem("hms_user");
  if (!saved) return null;
  try {
    return JSON.parse(saved);
  } catch {
    localStorage.removeItem("hms_user");
    localStorage.removeItem("hms_token");
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem("hms_token"));
  const navigate = useNavigate();

  const login = useCallback((authResponse) => {
    const userData = {
      userId: authResponse.userId,
      username: authResponse.username,
      email: authResponse.email,
      roles: Array.isArray(authResponse.roles) ? authResponse.roles : [],
    };

    localStorage.setItem("hms_token", authResponse.token);
    localStorage.setItem("hms_user", JSON.stringify(userData));

    setToken(authResponse.token);
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("hms_token");
    localStorage.removeItem("hms_user");
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      navigate("/login", {
        replace: true,
        state: { message: "Your session expired. Please log in again." },
      });
    });

    return () => setUnauthorizedHandler(null);
  }, [logout, navigate]);

  const hasRole = useCallback(
    (role) => Array.isArray(user?.roles) && user.roles.includes(role),
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, token, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}
