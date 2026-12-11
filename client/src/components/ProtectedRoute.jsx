import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="muted center-text">Loading...</p>;
  }
  if (!user) {
    // send to login, and remember where the user wanted to go
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
}