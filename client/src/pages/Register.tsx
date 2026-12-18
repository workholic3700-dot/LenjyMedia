import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("Tanzania");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const phonePlaceholder =
    country === "Tanzania" ? "e.g. 0712345678" : "e.g. 0712345678";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!phone.trim()) {
      setError("Phone number is required.");
      return;
    }

    try {
      setLoading(true);

      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        country,
        password,
      });

      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create account.",
      );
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

        <h1 style={{ fontSize: "28px", marginBottom: "8px" }}>
          Create Account
        </h1>

        <p style={{ color: "#999", marginBottom: "25px" }}>
          Join LenjyMedia and enjoy your favourite movies.
        </p>

        {error && <div style={errorStyle}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <label htmlFor="fullName" style={labelStyle}>
            Full Name
          </label>

          <input
            id="fullName"
            type="text"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Enter your full name"
            autoComplete="name"
            required
            style={inputStyle}
          />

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

          <label htmlFor="country" style={labelStyle}>
            Country
          </label>

          <select
            id="country"
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            required
            style={inputStyle}
          >
            <option value="Tanzania">Tanzania (+255)</option>
            <option value="Kenya">Kenya (+254)</option>
          </select>

          <label htmlFor="phone" style={labelStyle}>
            Phone Number
          </label>

          <input
            id="phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder={phonePlaceholder}
            autoComplete="tel"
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
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            minLength={8}
            required
            style={inputStyle}
          />

          <label htmlFor="confirmPassword" style={labelStyle}>
            Confirm Password
          </label>

          <input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Enter your password again"
            autoComplete="new-password"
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
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p style={{ color: "#aaa", textAlign: "center", marginTop: "25px" }}>
          Already have an account?{" "}
          <Link to="/login" style={linkStyle}>
            Sign In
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
  maxWidth: "450px",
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
  marginBottom: "30px",
};

const labelStyle = {
  display: "block",
  color: "#ccc",
  fontSize: "13px",
  margin: "16px 0 8px",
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

export default Register;
