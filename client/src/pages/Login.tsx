import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    try {
      setLoading(true);

      await login(email.trim(), password);

      navigate("/customer-dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to log in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/" style={brandStyle}>
          LENJYMEDIA
        </Link>

        <h1 style={{ fontSize: "28px", marginBottom: "8px" }}>Welcome Back</h1>

        <p style={{ color: "#999", marginBottom: "28px" }}>
          Sign in to continue enjoying your movies.
        </p>

        {error && <div style={errorStyle}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <label htmlFor="email" style={labelStyle}>
            Email Address
          </label>

          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            autoComplete="email"
            required
            style={inputStyle}
          />

          <label htmlFor="password" style={labelStyle}>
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

          <button
            type="submit"
            disabled={loading}
            style={{
              ...buttonStyle,
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p style={{ color: "#aaa", textAlign: "center", marginTop: "25px" }}>
          Don't have an account?{" "}
          <Link to="/register" style={linkStyle}>
            Create Account
          </Link>
        </p>

        <p style={{ textAlign: "center", marginTop: "20px" }}>
          <Link to="/" style={linkStyle}>
            ← Back to Home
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

const containerStyle = {
  width: "100%",
  maxWidth: "420px",
  background: "#191919",
  border: "1px solid #303030",
  borderRadius: "12px",
  padding: "35px",
  boxSizing: "border-box" as const,
};

const brandStyle = {
  display: "block",
  color: "#d4a63f",
  fontSize: "23px",
  fontWeight: 800,
  textDecoration: "none",
  marginBottom: "35px",
};

const labelStyle = {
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
  fontWeight: 700,
  fontSize: "15px",
  cursor: "pointer",
};

const linkStyle = {
  color: "#e3b64e",
  textDecoration: "none",
};

const errorStyle = {
  background: "#421f25",
  color: "#ffb5bd",
  padding: "12px",
  borderRadius: "6px",
  fontSize: "13px",
};

export default Login;
