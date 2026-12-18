import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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

function CustomerAccount() {
  const { customer, loading: authLoading } = useAuth();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (!customer) {
      setLoading(false);
      return;
    }

    const fetchPayments = async () => {
      try {
        const response = await fetch(`${API_URL}/payments/my`, {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load payment history.");
        }

        setPayments(data.payments || []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load payment history.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchPayments();
  }, [customer, authLoading]);

  const formatMoney = (amount: number | string, currency: string) =>
    new Intl.NumberFormat("en-TZ", {
      style: "currency",
      currency: currency || "TZS",
      maximumFractionDigits: 0,
    }).format(Number(amount));

  if (authLoading || loading) {
    return (
      <main style={pageStyle}>
        <p>Loading your account...</p>
      </main>
    );
  }

  if (!customer) {
    return (
      <main style={pageStyle}>
        <div style={messageStyle}>
          <h1>Sign In Required</h1>
          <p>Please sign in to access your customer account.</p>
          <Link to="/login" style={buttonStyle}>
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main style={pageStyle}>
      <div style={contentStyle}>
        <Link to="/" style={backLink}>
          ← Back to Home
        </Link>

        <h1 style={headingStyle}>My Account</h1>
        <p style={subtitleStyle}>
          Manage your LenjyMedia account and view your purchases.
        </p>

        <section style={profileCard}>
          <div style={avatarStyle}>
            {customer.full_name.charAt(0).toUpperCase()}
          </div>

          <div>
            <h2 style={{ margin: "0 0 8px" }}>{customer.full_name}</h2>

            <p style={profileText}>{customer.email}</p>
            <p style={profileText}>
              {customer.phone || "No phone number added"}
            </p>

            <span style={accountBadge}>Customer Account</span>
          </div>
        </section>

        <section style={{ marginTop: "45px" }}>
          <div style={sectionHeader}>
            <h2>Payment History</h2>
            <span style={countStyle}>{payments.length} transaction(s)</span>
          </div>

          {error ? (
            <div style={messageStyle}>
              <p>{error}</p>
            </div>
          ) : payments.length === 0 ? (
            <div style={emptyStyle}>
              <h3>No Purchases Yet</h3>
              <p>
                Your movie payment history will appear here when you make a
                purchase.
              </p>
              <Link to="/movies" style={buttonStyle}>
                Explore Movies
              </Link>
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

        <section style={quickLinks}>
          <h2>Quick Links</h2>

          <div style={quickLinksGrid}>
            <Link to="/movies" style={quickLinkCard}>
              Browse Movies →
            </Link>

            <Link to="/login" style={quickLinkCard}>
              Account Sign In →
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

const pageStyle = {
  minHeight: "100vh",
  background: "#101010",
  color: "#fff",
  padding: "35px 20px",
  fontFamily: "Arial, sans-serif",
};

const contentStyle = {
  maxWidth: "1100px",
  margin: "0 auto",
};

const backLink = {
  color: "#d4a63f",
  textDecoration: "none",
};

const headingStyle = {
  fontSize: "36px",
  margin: "25px 0 8px",
};

const subtitleStyle = {
  color: "#999",
  lineHeight: 1.7,
};

const profileCard = {
  display: "flex",
  alignItems: "center",
  gap: "25px",
  background: "#191919",
  border: "1px solid #333",
  borderRadius: "10px",
  padding: "30px",
  marginTop: "30px",
};

const avatarStyle = {
  width: "75px",
  height: "75px",
  flexShrink: 0,
  borderRadius: "50%",
  background: "#d4a63f",
  color: "#111",
  display: "grid",
  placeItems: "center",
  fontSize: "30px",
  fontWeight: 800,
};

const profileText = {
  color: "#aaa",
  margin: "5px 0",
  fontSize: "14px",
};

const accountBadge = {
  display: "inline-block",
  marginTop: "10px",
  color: "#d4a63f",
  fontSize: "11px",
  fontWeight: 700,
};

const sectionHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap" as const,
  gap: "12px",
};

const countStyle = {
  color: "#999",
  fontSize: "13px",
};

const tableWrapper = {
  overflowX: "auto" as const,
  background: "#191919",
  border: "1px solid #333",
  borderRadius: "8px",
  marginTop: "20px",
};

const tableStyle = {
  width: "100%",
  borderCollapse: "collapse" as const,
  minWidth: "700px",
  textAlign: "left" as const,
};

const cellStyle = {
  padding: "16px",
  borderBottom: "1px solid #303030",
  fontSize: "13px",
  color: "#ccc",
};

const statusStyle = {
  fontSize: "11px",
  fontWeight: 800,
};

const emptyStyle = {
  textAlign: "center" as const,
  background: "#191919",
  border: "1px solid #333",
  borderRadius: "8px",
  padding: "40px 20px",
  color: "#aaa",
  marginTop: "20px",
};

const messageStyle = {
  textAlign: "center" as const,
  padding: "35px 20px",
  color: "#aaa",
};

const buttonStyle = {
  display: "inline-block",
  background: "#d4a63f",
  color: "#111",
  padding: "12px 20px",
  borderRadius: "5px",
  textDecoration: "none",
  fontWeight: 700,
  marginTop: "15px",
};

const quickLinks = {
  marginTop: "45px",
};

const quickLinksGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: "15px",
  marginTop: "20px",
};

const quickLinkCard = {
  background: "#191919",
  border: "1px solid #333",
  borderRadius: "7px",
  padding: "20px",
  color: "#d4a63f",
  textDecoration: "none",
};

export default CustomerAccount;
