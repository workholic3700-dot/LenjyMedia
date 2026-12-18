import { useCallback, useEffect, useState } from "react";

interface Payment {
  id: number;
  customer_id: number;
  movie_id: number;
  customer_name: string;
  customer_email: string;
  movie_title: string;
  amount: string;
  currency: string;
  payment_method: string;
  transaction_reference: string;
  status: "pending" | "verified" | "failed";
  created_at: string;
  verified_at: string | null;
}

const API_URL = "/api";

function AdminPayments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/payments/admin/all`, {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load payments.");
      }

      setPayments(data.payments || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const updatePayment = async (
    paymentId: number,
    action: "verify" | "fail",
  ) => {
    const actionText =
      action === "verify"
        ? "verify this payment"
        : "mark this payment as failed";

    if (!window.confirm(`Are you sure you want to ${actionText}?`)) {
      return;
    }

    try {
      setProcessingId(paymentId);
      setError("");

      const response = await fetch(
        `${API_URL}/payments/admin/${paymentId}/${action}`,
        {
          method: "PATCH",
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Payment update failed.");
      }

      await fetchPayments();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update payment.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  const filteredPayments =
    filter === "all"
      ? payments
      : payments.filter((payment) => payment.status === filter);

  const pendingCount = payments.filter(
    (payment) => payment.status === "pending",
  ).length;

  const verifiedCount = payments.filter(
    (payment) => payment.status === "verified",
  ).length;

  const failedCount = payments.filter(
    (payment) => payment.status === "failed",
  ).length;

  const totalRevenue = payments
    .filter((payment) => payment.status === "verified")
    .reduce((total, payment) => total + Number(payment.amount), 0);

  const formatMoney = (amount: number | string) =>
    new Intl.NumberFormat("en-TZ", {
      style: "currency",
      currency: "TZS",
      maximumFractionDigits: 0,
    }).format(Number(amount));

  const formatDate = (date: string) =>
    new Date(date).toLocaleString("en-TZ", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  const statusStyle = (status: Payment["status"]) => {
    const styles = {
      pending: {
        background: "#3b2e16",
        color: "#f5c76a",
      },
      verified: {
        background: "#173b2c",
        color: "#70d6a1",
      },
      failed: {
        background: "#421f25",
        color: "#f28b96",
      },
    };

    return styles[status];
  };

  const cardStyle = {
    background: "#181818",
    border: "1px solid #303030",
    borderRadius: "10px",
    padding: "20px",
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#101010",
        color: "#ffffff",
        padding: "30px",
      }}
    >
      <div style={{ maxWidth: "1250px", margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "30px",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: "28px" }}>Payment Management</h1>
            <p style={{ color: "#999" }}>
              Review and manage customer movie payments.
            </p>
          </div>

          <button
            onClick={fetchPayments}
            disabled={loading}
            style={{
              padding: "11px 18px",
              background: "#d4a63f",
              color: "#111",
              border: "none",
              borderRadius: "6px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {loading ? "Loading..." : "Refresh Payments"}
          </button>
        </header>

        {error && (
          <div
            style={{
              background: "#421f25",
              color: "#ffb5bd",
              padding: "14px",
              borderRadius: "7px",
              marginBottom: "20px",
            }}
          >
            {error}
          </div>
        )}

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: "15px",
            marginBottom: "30px",
          }}
        >
          <div style={cardStyle}>
            <p style={{ color: "#aaa" }}>Total Submissions</p>
            <h2>{payments.length}</h2>
          </div>

          <div style={cardStyle}>
            <p style={{ color: "#aaa" }}>Pending Payments</p>
            <h2 style={{ color: "#f5c76a" }}>{pendingCount}</h2>
          </div>

          <div style={cardStyle}>
            <p style={{ color: "#aaa" }}>Verified Payments</p>
            <h2 style={{ color: "#70d6a1" }}>{verifiedCount}</h2>
          </div>

          <div style={cardStyle}>
            <p style={{ color: "#aaa" }}>Failed Payments</p>
            <h2 style={{ color: "#f28b96" }}>{failedCount}</h2>
          </div>

          <div style={cardStyle}>
            <p style={{ color: "#aaa" }}>Verified Revenue</p>
            <h2 style={{ color: "#d4a63f", fontSize: "22px" }}>
              {formatMoney(totalRevenue)}
            </h2>
          </div>
        </section>

        <section style={cardStyle}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "15px",
              marginBottom: "20px",
            }}
          >
            <h2 style={{ margin: 0 }}>Customer Transactions</h2>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              style={{
                padding: "10px",
                background: "#252525",
                color: "#fff",
                border: "1px solid #444",
                borderRadius: "6px",
              }}
            >
              <option value="all">All Payments</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          {loading ? (
            <p style={{ color: "#aaa" }}>Loading payments...</p>
          ) : filteredPayments.length === 0 ? (
            <p style={{ color: "#aaa" }}>No payments found in this category.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  minWidth: "850px",
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr style={{ color: "#d4a63f" }}>
                    {[
                      "Customer",
                      "Movie",
                      "Amount",
                      "Method",
                      "Transaction Reference",
                      "Status",
                      "Date",
                      "Action",
                    ].map((heading) => (
                      <th
                        key={heading}
                        style={{
                          padding: "14px 10px",
                          borderBottom: "1px solid #444",
                        }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredPayments.map((payment) => (
                    <tr key={payment.id}>
                      <td style={{ padding: "14px 10px" }}>
                        <strong>{payment.customer_name}</strong>
                        <br />
                        <small style={{ color: "#999" }}>
                          {payment.customer_email}
                        </small>
                      </td>

                      <td style={{ padding: "14px 10px" }}>
                        {payment.movie_title}
                      </td>

                      <td style={{ padding: "14px 10px" }}>
                        {formatMoney(payment.amount)}
                      </td>

                      <td style={{ padding: "14px 10px" }}>
                        {payment.payment_method}
                      </td>

                      <td style={{ padding: "14px 10px" }}>
                        {payment.transaction_reference}
                      </td>

                      <td style={{ padding: "14px 10px" }}>
                        <span
                          style={{
                            ...statusStyle(payment.status),
                            padding: "5px 9px",
                            borderRadius: "20px",
                            fontSize: "12px",
                          }}
                        >
                          {payment.status.toUpperCase()}
                        </span>
                      </td>

                      <td style={{ padding: "14px 10px" }}>
                        {formatDate(payment.created_at)}
                      </td>

                      <td style={{ padding: "14px 10px" }}>
                        {payment.status === "pending" ? (
                          <div
                            style={{
                              display: "flex",
                              gap: "7px",
                            }}
                          >
                            <button
                              disabled={processingId === payment.id}
                              onClick={() =>
                                updatePayment(payment.id, "verify")
                              }
                              style={{
                                background: "#247447",
                                color: "#fff",
                                border: "none",
                                padding: "8px 10px",
                                borderRadius: "5px",
                                cursor: "pointer",
                              }}
                            >
                              Verify
                            </button>

                            <button
                              disabled={processingId === payment.id}
                              onClick={() => updatePayment(payment.id, "fail")}
                              style={{
                                background: "#8b3038",
                                color: "#fff",
                                border: "none",
                                padding: "8px 10px",
                                borderRadius: "5px",
                                cursor: "pointer",
                              }}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: "#888" }}>No action</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default AdminPayments;
