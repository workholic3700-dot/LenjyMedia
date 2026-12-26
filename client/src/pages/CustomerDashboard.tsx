import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_URL = "/api";

interface Payment {
  id: number;
  movie_id: number;
  movie_title?: string;
  amount: string | number;
  currency: string;
  payment_method: string;
  transaction_reference: string;
  status: "pending" | "verified" | "failed";
  created_at: string;
}

function CustomerDashboard() {
  const { customer, logout } = useAuth();
  const navigate = useNavigate();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const response = await fetch(`${API_URL}/payments/my`, {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load your dashboard.");
        }

        setPayments(data.payments || []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your payment history.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchPayments();
  }, []);

  const myMovies = useMemo(() => {
    const verifiedPayments = payments.filter(
      (payment) => payment.status === "verified",
    );

    const uniqueMovies = new Map<number, Payment>();

    verifiedPayments.forEach((payment) => {
      if (!uniqueMovies.has(payment.movie_id)) {
        uniqueMovies.set(payment.movie_id, payment);
      }
    });

    return Array.from(uniqueMovies.values());
  }, [payments]);

  const formatMoney = (amount: number | string, currency: string) =>
    new Intl.NumberFormat("en-TZ", {
      style: "currency",
      currency: currency || "TZS",
      maximumFractionDigits: 0,
    }).format(Number(amount));

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to log out.");
      setLoggingOut(false);
    }
  };

  if (!customer) {
    return null;
  }

  return (
    <main style={pageStyle}>
      <div style={containerStyle}>
        <header style={headerStyle}>
          <Link to="/" style={logoStyle}>
            LENJYMEDIA
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            style={logoutButton}
          >
            {loggingOut ? "Logging out..." : "Log Out"}
          </button>
        </header>

        <section style={welcomeStyle}>
          <div>
            <p style={eyebrowStyle}>CUSTOMER DASHBOARD</p>

            <h1 style={welcomeHeading}>
              Welcome back, {customer.full_name.split(" ")[0]}!
            </h1>

            <p style={subtitleStyle}>
              Manage your movies, payments and LenjyMedia account.
            </p>
          </div>

          <div style={avatarStyle}>
            {customer.full_name.charAt(0).toUpperCase()}
          </div>
        </section>

        {error && <div style={errorStyle}>{error}</div>}

        <section style={statsGrid}>
          <div style={statCard}>
            <span style={statLabel}>MY MOVIES</span>
            <strong style={statNumber}>
              {loading ? "..." : myMovies.length}
            </strong>
            <span style={statDescription}>Verified movie purchases</span>
          </div>

          <div style={statCard}>
            <span style={statLabel}>TRANSACTIONS</span>
            <strong style={statNumber}>
              {loading ? "..." : payments.length}
            </strong>
            <span style={statDescription}>Total payment records</span>
          </div>

          <div style={statCard}>
            <span style={statLabel}>PENDING PAYMENTS</span>
            <strong style={statNumber}>
              {loading
                ? "..."
                : payments.filter((p) => p.status === "pending").length}
            </strong>
            <span style={statDescription}>Awaiting verification</span>
          </div>
        </section>

        <section style={sectionStyle}>
          <div style={sectionHeader}>
            <div>
              <h2 style={sectionTitle}>My Movies</h2>
              <p style={sectionDescription}>Your verified movie purchases.</p>
            </div>

            <Link to="/movies" style={goldLink}>
              Browse Movies →
            </Link>
          </div>

          {loading ? (
            <p style={mutedText}>Loading your movies...</p>
          ) : myMovies.length === 0 ? (
            <div style={emptyStyle}>
              <h3>You haven't unlocked any movies yet.</h3>
              <p>
                Explore our movie collection and purchase a movie to watch it
                here.
              </p>
              <Link to="/movies" style={primaryButton}>
                Explore Movies
              </Link>
            </div>
          ) : (
            <div style={movieGrid}>
              {myMovies.map((payment) => (
                <article key={payment.movie_id} style={movieCard}>
                  <div style={movieIcon}>▶</div>

                  <div style={{ flex: 1 }}>
                    <h3 style={movieTitle}>
                      {payment.movie_title || `Movie #${payment.movie_id}`}
                    </h3>

                    <p style={mutedText}>Payment verified</p>

                    <Link to={`/watch/${payment.movie_id}`} style={watchLink}>
                      Watch Movie →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section style={sectionStyle}>
          <div style={sectionHeader}>
            <div>
              <h2 style={sectionTitle}>Payment History</h2>
              <p style={sectionDescription}>
                Track your movie payments and transactions.
              </p>
            </div>

            <Link to="/account" style={goldLink}>
              Full Account →
            </Link>
          </div>

          {loading ? (
            <p style={mutedText}>Loading payment history...</p>
          ) : payments.length === 0 ? (
            <div style={emptyStyle}>
              <h3>No transactions yet</h3>
              <p>Your movie payment records will appear here.</p>
            </div>
          ) : (
            <div style={tableWrapper}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={cellStyle}>Movie</th>
                    <th style={cellStyle}>Amount</th>
                    <th style={cellStyle}>Method</th>
                    <th style={cellStyle}>Status</th>
                    <th style={cellStyle}>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td style={cellStyle}>
                        {payment.movie_title || `Movie #${payment.movie_id}`}
                      </td>

                      <td style={cellStyle}>
                        {formatMoney(payment.amount, payment.currency)}
                      </td>

                      <td style={cellStyle}>{payment.payment_method}</td>

                      <td style={cellStyle}>
                        <span
                          style={{
                            ...statusStyle,
                            color:
                              payment.status === "verified"
                                ? "#70d6a1"
                                : payment.status === "failed"
                                  ? "#ff7777"
                                  : "#e3b64e",
                          }}
                        >
                          {payment.status.toUpperCase()}
                        </span>
                      </td>

                      <td style={cellStyle}>
                        {new Date(payment.created_at).toLocaleDateString(
                          "en-TZ",
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section style={sectionStyle}>
          <h2 style={sectionTitle}>My Account</h2>

          <div style={profileCard}>
            <div style={profileAvatar}>
              {customer.full_name.charAt(0).toUpperCase()}
            </div>

            <div style={{ flex: 1 }}>
              <h3 style={profileName}>{customer.full_name}</h3>
              <p style={profileText}>{customer.email}</p>
              <p style={profileText}>
                {customer.phone || "No phone number added"}
              </p>
              <p style={profileText}>
                {customer.country || "Country not provided"}
              </p>
            </div>

            <Link to="/account" style={goldLink}>
              View Account →
            </Link>
          </div>
        </section>

        <footer style={footerStyle}>
          <Link to="/" style={footerLink}>
            Home
          </Link>

          <Link to="/movies" style={footerLink}>
            Movies
          </Link>

          <Link to="/account" style={footerLink}>
            My Account
          </Link>
        </footer>
      </div>
    </main>
  );
}

const pageStyle = {
  minHeight: "100vh",
  background: "#090909",
  color: "#fff",
  padding: "25px 18px 50px",
  fontFamily: "Arial, sans-serif",
};

const containerStyle = {
  maxWidth: "1150px",
  margin: "0 auto",
};

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "15px",
  paddingBottom: "22px",
  borderBottom: "1px solid #292929",
};

const logoStyle = {
  color: "#d6a64f",
  fontSize: "23px",
  fontWeight: 800,
  textDecoration: "none",
  letterSpacing: "1px",
};

const logoutButton = {
  background: "transparent",
  border: "1px solid #555",
  color: "#fff",
  padding: "10px 17px",
  borderRadius: "6px",
  cursor: "pointer",
};

const welcomeStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "20px",
  padding: "40px 0 30px",
};

const eyebrowStyle = {
  color: "#d6a64f",
  fontSize: "11px",
  fontWeight: 800,
  letterSpacing: "2px",
};

const welcomeHeading = {
  fontSize: "clamp(25px, 5vw, 36px)",
  margin: "10px 0",
};

const subtitleStyle = {
  color: "#999",
  lineHeight: 1.6,
};

const avatarStyle = {
  width: "65px",
  height: "65px",
  flexShrink: 0,
  borderRadius: "50%",
  background: "#d6a64f",
  color: "#111",
  display: "grid",
  placeItems: "center",
  fontSize: "27px",
  fontWeight: 800,
};

const statsGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
  gap: "15px",
};

const statCard = {
  background: "#191919",
  border: "1px solid #303030",
  borderRadius: "9px",
  padding: "22px",
};

const statLabel = {
  display: "block",
  color: "#999",
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "1px",
};

const statNumber = {
  display: "block",
  color: "#d6a64f",
  fontSize: "32px",
  margin: "12px 0 5px",
};

const statDescription = {
  color: "#888",
  fontSize: "12px",
};

const sectionStyle = {
  marginTop: "45px",
};

const sectionHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap" as const,
  gap: "12px",
  marginBottom: "18px",
};

const sectionTitle = {
  fontSize: "22px",
  margin: "0 0 8px",
};

const sectionDescription = {
  color: "#888",
  fontSize: "13px",
  margin: 0,
};

const goldLink = {
  color: "#d6a64f",
  textDecoration: "none",
  fontSize: "13px",
  fontWeight: 700,
};

const mutedText = {
  color: "#999",
  fontSize: "13px",
};

const emptyStyle = {
  background: "#191919",
  border: "1px solid #303030",
  borderRadius: "9px",
  padding: "30px 20px",
  textAlign: "center" as const,
  color: "#aaa",
};

const primaryButton = {
  display: "inline-block",
  background: "#d6a64f",
  color: "#111",
  padding: "12px 20px",
  borderRadius: "5px",
  textDecoration: "none",
  fontWeight: 700,
  marginTop: "10px",
};

const movieGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
  gap: "15px",
};

const movieCard = {
  display: "flex",
  alignItems: "center",
  gap: "15px",
  background: "#191919",
  border: "1px solid #303030",
  borderRadius: "9px",
  padding: "18px",
};

const movieIcon = {
  width: "48px",
  height: "48px",
  flexShrink: 0,
  borderRadius: "7px",
  background: "#302719",
  color: "#d6a64f",
  display: "grid",
  placeItems: "center",
  fontSize: "20px",
};

const movieTitle = {
  fontSize: "15px",
  margin: "0 0 7px",
};

const watchLink = {
  display: "inline-block",
  color: "#d6a64f",
  textDecoration: "none",
  fontSize: "13px",
  fontWeight: 700,
  marginTop: "5px",
};

const tableWrapper = {
  overflowX: "auto" as const,
  background: "#191919",
  border: "1px solid #303030",
  borderRadius: "8px",
};

const tableStyle = {
  width: "100%",
  minWidth: "650px",
  borderCollapse: "collapse" as const,
  textAlign: "left" as const,
};

const cellStyle = {
  padding: "15px",
  borderBottom: "1px solid #303030",
  color: "#ccc",
  fontSize: "13px",
};

const statusStyle = {
  fontSize: "11px",
  fontWeight: 800,
};

const profileCard = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap" as const,
  gap: "18px",
  background: "#191919",
  border: "1px solid #303030",
  borderRadius: "9px",
  padding: "22px",
};

const profileAvatar = {
  width: "55px",
  height: "55px",
  flexShrink: 0,
  borderRadius: "50%",
  background: "#d6a64f",
  color: "#111",
  display: "grid",
  placeItems: "center",
  fontSize: "23px",
  fontWeight: 800,
};

const profileName = {
  margin: "0 0 8px",
  fontSize: "16px",
};

const profileText = {
  margin: "5px 0",
  color: "#999",
  fontSize: "13px",
};

const errorStyle = {
  background: "#421f25",
  color: "#ffb5bd",
  borderRadius: "7px",
  padding: "13px",
  marginTop: "15px",
  fontSize: "13px",
};

const footerStyle = {
  display: "flex",
  flexWrap: "wrap" as const,
  gap: "22px",
  borderTop: "1px solid #292929",
  marginTop: "50px",
  paddingTop: "22px",
};

const footerLink = {
  color: "#999",
  textDecoration: "none",
  fontSize: "13px",
};

export default CustomerDashboard;
