import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";

function AdminLogoutButton() {
  const { admin, logoutAdmin } = useAdminAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogout = async () => {
    try {
      setLoading(true);
      setError("");

      await logoutAdmin();
      navigate("/admin/login", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Logout failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {admin && (
        <div style={containerStyle}>
          <div>
            <strong style={{ color: "#fff" }}>{admin.full_name}</strong>
            <p style={{ color: "#999", fontSize: "12px", margin: "5px 0" }}>
              {admin.email}
            </p>
          </div>

          <button onClick={handleLogout} disabled={loading} style={buttonStyle}>
            {loading ? "Logging out..." : "Logout"}
          </button>

          {error && (
            <p style={{ color: "#ff7777", fontSize: "12px" }}>{error}</p>
          )}
        </div>
      )}
    </div>
  );
}

const containerStyle = {
  padding: "15px",
  borderTop: "1px solid #333",
};

const buttonStyle = {
  marginTop: "12px",
  padding: "10px 16px",
  background: "#382326",
  color: "#ffb5bd",
  border: "1px solid #63363d",
  borderRadius: "5px",
  cursor: "pointer",
};

export default AdminLogoutButton;
