import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";

const API_URL = "/api";

function AdminLogin() {
  const navigate = useNavigate();
  const { refreshAdmin } = useAdminAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/admin-auth/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Administrator login failed.");
      }

      await refreshAdmin();
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={pageStyle}>
      <div style={loginCard}>
        <Link to="/" style={logoStyle}>
          LENJYMEDIA
        </Link>

        <p style={labelStyle}>ADMINISTRATION PORTAL</p>

        <h1 style={headingStyle}>Administrator Login</h1>

        <p style={descriptionStyle}>
          Sign in to manage movies, customers, categories and payments.
        </p>

        {error && <div style={errorStyle}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <label style={fieldLabel} htmlFor="email">
            Administrator Email
          </label>

          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter administrator email"
            autoComplete="username"
            required
            style={inputStyle}
          />

          <label style={fieldLabel} htmlFor="password">
            Password
          </label>

          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
            style={inputStyle}
          />

          <button type="submit" disabled={loading} style={buttonStyle}>
            {loading ? "Signing in..." : "Access Dashboard"}
          </button>
        </form>

        <p style={footerStyle}>
          <Link to="/" style={backLink}>
            ← Return to website
          </Link>
        </p>
      </div>
    </main>
  );
}

const pageStyle = {
  minHeight: "100vh",
  background: "#101010",
  color: "#fff",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  padding: "25px",
  fontFamily: "Arial, sans-serif",
};

const loginCard = {
  width: "100%",
  maxWidth: "430px",
  background: "#191919",
  border: "1px solid #333",
  borderRadius: "12px",
  padding: "35px",
  boxSizing: "border-box" as const,
};

const logoStyle = {
  color: "#d4a63f",
  fontSize: "24px",
  fontWeight: 900,
  textDecoration: "none",
  letterSpacing: "1px",
};

const labelStyle = {
  color: "#d4a63f",
  fontSize: "11px",
  fontWeight: 800,
  letterSpacing: "2px",
  marginTop: "35px",
};

const headingStyle = {
  fontSize: "27px",
  margin: "12px 0",
};

const descriptionStyle = {
  color: "#999",
  fontSize: "14px",
  lineHeight: 1.7,
  marginBottom: "25px",
};

const fieldLabel = {
  display: "block",
  color: "#ccc",
  fontSize: "13px",
  margin: "18px 0 8px",
};

const inputStyle = {
  width: "100%",
  padding: "13px",
  background: "#101010",
  border: "1px solid #444",
  borderRadius: "6px",
  color: "#fff",
  fontSize: "14px",
  boxSizing: "border-box" as const,
};

const buttonStyle = {
  width: "100%",
  marginTop: "25px",
  padding: "14px",
  background: "#d4a63f",
  color: "#111",
  border: "none",
  borderRadius: "6px",
  fontWeight: 800,
  cursor: "pointer",
};

const errorStyle = {
  background: "#421f25",
  color: "#ffb5bd",
  padding: "12px",
  borderRadius: "6px",
  fontSize: "13px",
};

const footerStyle = {
  textAlign: "center" as const,
  marginTop: "25px",
};

const backLink = {
  color: "#d4a63f",
  textDecoration: "none",
  fontSize: "13px",
};

export default AdminLogin;
