import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function CustomerProtectedRoute() {
  const { customer, loading } = useAuth();

  if (loading) {
    return (
      <main
        style={{
          minHeight: "100vh",
          background: "#101010",
          color: "#fff",
          display: "grid",
          placeItems: "center",
        }}
      >
        Checking your account...
      </main>
    );
  }

  if (!customer) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default CustomerProtectedRoute;
