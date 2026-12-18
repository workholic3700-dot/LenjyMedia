import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLogoutButton from "../components/AdminLogoutButton";

const API_URL = "/api";

interface DashboardData {
  movies: {
    total: number;
    published: number;
    drafts: number;
    free: number;
    premium: number;
  };
  customers: {
    total: number;
  };
  payments: {
    total: number;
    pending: number;
    verified: number;
    failed: number;
    revenue: number;
    currency: string;
  };
  recentPayments: {
    id: number;
    customer_name: string;
    movie_title: string;
    amount: string;
    currency: string;
    status: string;
    created_at: string;
  }[];
}

function AdminDashboard() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await fetch(`${API_URL}/admin/dashboard`, {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load dashboard.");
        }

        setDashboard(data.dashboard);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load dashboard.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat("en-TZ", {
      style: "currency",
      currency: "TZS",
      maximumFractionDigits: 0,
    }).format(amount);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-TZ", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const cardStyle = {
    background: "#191919",
    border: "1px solid #303030",
    borderRadius: "10px",
    padding: "22px",
  };
  const navigation = [
    { label: "Overview", path: "/admin", icon: "◫", active: true },
    { label: "Movies", path: "/admin/movies", icon: "🎬" },
    { label: "Categories", path: "/admin/categories", icon: "▦" },
    { label: "Videos", path: "/admin/videos", icon: "▶" },
    { label: "Customers", path: "/admin/customers", icon: "♙" },
    { label: "Payments", path: "/admin/payments", icon: "▤" },
  ];

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        background: "#101010",
        color: "#fff",
        fontFamily: "Arial, sans-serif",
      }}
    >
      {/* SIDEBAR */}
      <aside
        style={{
          width: "240px",
          background: "#171717",
          borderRight: "1px solid #303030",
          padding: "25px 15px",
          flexShrink: 0,
        }}
      >
        <Link
          to="/"
          style={{
            color: "#d4a63f",
            fontSize: "23px",
            fontWeight: 800,
            textDecoration: "none",
            display: "block",
            marginBottom: "35px",
            paddingLeft: "10px",
          }}
        >
          LENJYMEDIA
        </Link>

        <p
          style={{
            color: "#777",
            fontSize: "11px",
            letterSpacing: "2px",
            paddingLeft: "10px",
          }}
        >
          ADMINISTRATION
        </p>

        <nav style={{ marginTop: "15px" }}>
          {navigation.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "13px 12px",
                marginBottom: "7px",
                borderRadius: "7px",
                textDecoration: "none",
                background: item.active ? "#302819" : "transparent",
                color: item.active ? "#e3b64e" : "#bbb",
                fontSize: "14px",
              }}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <div
          style={{
            borderTop: "1px solid #333",
            marginTop: "30px",
            padding: "20px 10px",
          }}
        >
          <Link
            to="/"
            style={{
              color: "#aaa",
              textDecoration: "none",
              fontSize: "13px",
            }}
          >
            ← Visit Website
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main style={{ flex: 1, padding: "30px", minWidth: 0 }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "35px",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: "27px" }}>Dashboard Overview</h1>
            <p style={{ color: "#999", fontSize: "14px" }}>
              Manage your LenjyMedia streaming platform.
            </p>
          </div>

          <span
            style={{
              background: "#302819",
              color: "#e3b64e",
              padding: "9px 15px",
              borderRadius: "20px",
              fontSize: "12px",
            }}
          >
            Administrator
          </span>
        </header>

        {loading && (
          <p style={{ color: "#aaa" }}>Loading dashboard statistics...</p>
        )}

        {error && (
          <div
            style={{
              background: "#421f25",
              color: "#ffb5bd",
              padding: "15px",
              borderRadius: "7px",
              marginBottom: "20px",
            }}
          >
            {error}
          </div>
        )}

        {dashboard && (
          <>
            {/* STATISTICS */}
            <section
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: "16px",
                marginBottom: "30px",
              }}
            >
              {[
                {
                  title: "Total Movies",
                  value: dashboard.movies.total,
                  detail: `${dashboard.movies.published} published`,
                },
                {
                  title: "Customers",
                  value: dashboard.customers.total,
                  detail: "Registered accounts",
                },
                {
                  title: "Pending Payments",
                  value: dashboard.payments.pending,
                  detail: "Awaiting review",
                },
                {
                  title: "Verified Revenue",
                  value: formatMoney(dashboard.payments.revenue),
                  detail: `${dashboard.payments.verified} verified payments`,
                },
              ].map((item) => (
                <div key={item.title} style={cardStyle}>
                  <p style={{ color: "#999", fontSize: "13px" }}>
                    {item.title}
                  </p>

                  <h2
                    style={{
                      color: "#e3b64e",
                      fontSize: "25px",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {item.value}
                  </h2>

                  <small style={{ color: "#777" }}>{item.detail}</small>
                </div>
              ))}
            </section>

            {/* MOVIE AND PAYMENT SUMMARY */}
            <section
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                gap: "16px",
                marginBottom: "30px",
              }}
            >
              <div style={cardStyle}>
                <h3>Movie Library</h3>

                <p style={{ color: "#aaa" }}>
                  Published: <strong>{dashboard.movies.published}</strong>
                </p>

                <p style={{ color: "#aaa" }}>
                  Drafts: <strong>{dashboard.movies.drafts}</strong>
                </p>

                <p style={{ color: "#aaa" }}>
                  Free: <strong>{dashboard.movies.free}</strong>
                </p>

                <p style={{ color: "#aaa" }}>
                  Premium: <strong>{dashboard.movies.premium}</strong>
                </p>

                <Link
                  to="/admin/movies"
                  style={{
                    color: "#e3b64e",
                    textDecoration: "none",
                    fontSize: "13px",
                  }}
                >
                  Manage Movies →
                </Link>
              </div>

              <div style={cardStyle}>
                <h3>Payment Summary</h3>

                <p style={{ color: "#aaa" }}>
                  Total submissions: <strong>{dashboard.payments.total}</strong>
                </p>

                <p style={{ color: "#e3b64e" }}>
                  Pending: <strong>{dashboard.payments.pending}</strong>
                </p>

                <p style={{ color: "#70d6a1" }}>
                  Verified: <strong>{dashboard.payments.verified}</strong>
                </p>

                <p style={{ color: "#f28b96" }}>
                  Failed: <strong>{dashboard.payments.failed}</strong>
                </p>
                <AdminLogoutButton />
                <Link
                  to="/admin/payments"
                  style={{
                    color: "#e3b64e",
                    textDecoration: "none",
                    fontSize: "13px",
                  }}
                >
                  Manage Payments →
                </Link>
              </div>
            </section>

            {/* RECENT TRANSACTIONS */}
            <section style={cardStyle}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                  marginBottom: "20px",
                }}
              >
                <h3 style={{ margin: 0 }}>Recent Transactions</h3>

                <Link
                  to="/admin/payments"
                  style={{
                    color: "#e3b64e",
                    textDecoration: "none",
                    fontSize: "13px",
                  }}
                >
                  Manage Payments →
                </Link>
              </div>

              {dashboard.recentPayments.length === 0 ? (
                <p style={{ color: "#888" }}>
                  No transactions have been submitted yet.
                </p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      minWidth: "600px",
                      textAlign: "left",
                    }}
                  >
                    <thead>
                      <tr style={{ color: "#d4a63f" }}>
                        <th style={{ padding: "12px" }}>Customer</th>
                        <th style={{ padding: "12px" }}>Movie</th>
                        <th style={{ padding: "12px" }}>Amount</th>
                        <th style={{ padding: "12px" }}>Status</th>
                        <th style={{ padding: "12px" }}>Date</th>
                      </tr>
                    </thead>

                    <tbody>
                      {dashboard.recentPayments.map((payment) => (
                        <tr key={payment.id}>
                          <td
                            style={{
                              padding: "12px",
                              borderTop: "1px solid #333",
                            }}
                          >
                            {payment.customer_name}
                          </td>

                          <td
                            style={{
                              padding: "12px",
                              borderTop: "1px solid #333",
                            }}
                          >
                            {payment.movie_title}
                          </td>

                          <td
                            style={{
                              padding: "12px",
                              borderTop: "1px solid #333",
                            }}
                          >
                            {formatMoney(Number(payment.amount))}
                          </td>

                          <td
                            style={{
                              padding: "12px",
                              borderTop: "1px solid #333",
                            }}
                          >
                            {payment.status.toUpperCase()}
                          </td>

                          <td
                            style={{
                              padding: "12px",
                              borderTop: "1px solid #333",
                            }}
                          >
                            {formatDate(payment.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
