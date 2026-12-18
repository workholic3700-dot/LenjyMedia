import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

const API_URL = "/api";

interface Movie {
  id: number;
  title: string;
  description?: string;
  price: string | number;
  access_type: string;
  poster_key?: string | null;
  status?: string;
}

interface Payment {
  id: number;
  movie_id: number;
  amount: string;
  currency: string;
  payment_method: string;
  transaction_reference: string;
  status: string;
  created_at: string;
}

function MoviePayment() {
  const { id } = useParams<{ id: string }>();

  const [movie, setMovie] = useState<Movie | null>(null);
  const [method, setMethod] = useState("M-Pesa");
  const [reference, setReference] = useState("");
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadPage = async () => {
      try {
        setLoading(true);

        const [movieResponse, paymentsResponse] = await Promise.all([
          fetch(`${API_URL}/movies/${id}`, {
            credentials: "include",
          }),
          fetch(`${API_URL}/payments/my`, {
            credentials: "include",
          }),
        ]);

        const movieData = await movieResponse.json();

        if (!movieResponse.ok) {
          throw new Error(movieData.message || "Unable to load movie.");
        }

        const movieRecord = movieData.movie || movieData;

        setMovie(movieRecord);

        if (movieRecord.access_type !== "premium") {
          setError("This movie does not require a premium purchase.");
        }

        if (paymentsResponse.ok) {
          const paymentData = await paymentsResponse.json();
          setPayments(paymentData.payments || []);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load payment page.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadPage();
  }, [id]);

  const formatMoney = (amount: number | string) =>
    new Intl.NumberFormat("en-TZ", {
      style: "currency",
      currency: "TZS",
      maximumFractionDigits: 0,
    }).format(Number(amount));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!movie) return;

    if (!reference.trim()) {
      setError("Enter your payment transaction reference.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch(`${API_URL}/payments`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          movie_id: movie.id,
          payment_method: method,
          transaction_reference: reference.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Payment submission failed.");
      }

      setSuccess(
        data.message ||
          "Payment submitted. Awaiting administrator verification.",
      );
      setReference("");

      const historyResponse = await fetch(`${API_URL}/payments/my`, {
        credentials: "include",
      });

      if (historyResponse.ok) {
        const historyData = await historyResponse.json();
        setPayments(historyData.payments || []);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Payment submission failed.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const posterUrl = movie?.poster_key
    ? `/uploads/posters/${movie.poster_key.replace(/^posters\//, "")}`
    : null;

  const moviePayments = payments.filter(
    (payment) => payment.movie_id === Number(id),
  );

  const latestPayment = moviePayments[0];

  if (loading) {
    return (
      <main style={pageStyle}>
        <p>Loading payment details...</p>
      </main>
    );
  }

  if (!movie) {
    return (
      <main style={pageStyle}>
        <h2>Movie not found</h2>
        <Link to="/movies" style={linkStyle}>
          Back to movies
        </Link>
      </main>
    );
  }

  return (
    <main style={pageStyle}>
      <div style={{ maxWidth: "850px", margin: "0 auto" }}>
        <Link to={`/movies/${movie.id}`} style={linkStyle}>
          ← Back to movie
        </Link>

        <h1 style={{ fontSize: "30px", marginTop: "25px" }}>Purchase Movie</h1>

        <p style={{ color: "#999" }}>
          Complete your payment submission to request access to this premium
          movie.
        </p>

        <section style={cardStyle}>
          <div
            style={{
              display: "flex",
              gap: "20px",
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            {posterUrl ? (
              <img
                src={posterUrl}
                alt={movie.title}
                style={{
                  width: "125px",
                  height: "165px",
                  objectFit: "cover",
                  borderRadius: "7px",
                }}
              />
            ) : (
              <div
                style={{
                  width: "125px",
                  height: "165px",
                  background: "#292929",
                  borderRadius: "7px",
                  display: "grid",
                  placeItems: "center",
                  color: "#777",
                }}
              >
                No poster
              </div>
            )}

            <div>
              <h2 style={{ margin: "0 0 10px" }}>{movie.title}</h2>

              <p style={{ color: "#aaa", margin: "5px 0" }}>Premium Movie</p>

              <h2 style={{ color: "#e3b64e", marginBottom: 0 }}>
                {formatMoney(movie.price)}
              </h2>
            </div>
          </div>
        </section>

        {error && <div style={errorStyle}>{error}</div>}
        {success && <div style={successStyle}>{success}</div>}

        {latestPayment?.status === "verified" ? (
          <section style={cardStyle}>
            <h2 style={{ color: "#70d6a1" }}>Purchase verified</h2>
            <p>Your payment has been verified. You can now watch this movie.</p>
            <Link to={`/watch/${movie.id}`} style={buttonLinkStyle}>
              Watch Movie
            </Link>
          </section>
        ) : latestPayment?.status === "pending" ? (
          <section style={cardStyle}>
            <h2 style={{ color: "#e3b64e" }}>Payment awaiting verification</h2>
            <p style={{ color: "#bbb" }}>
              Your transaction reference has been submitted. Please wait for the
              administrator to verify your payment.
            </p>
            <p>
              Reference: <strong>{latestPayment.transaction_reference}</strong>
            </p>
          </section>
        ) : (
          <section style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>Payment Information</h2>

            <p style={{ color: "#bbb", lineHeight: 1.7 }}>
              Make your payment using the official LenjyMedia payment
              instructions. Enter the transaction reference you receive after
              completing the payment.
            </p>

            <p style={{ color: "#e3b64e", fontSize: "13px" }}>
              Only use payment details officially provided by LenjyMedia.
              Payment destination details must be configured before accepting
              real customer payments.
            </p>

            <form onSubmit={handleSubmit}>
              <label style={labelStyle} htmlFor="payment-method">
                Payment Method
              </label>

              <select
                id="payment-method"
                value={method}
                onChange={(event) => setMethod(event.target.value)}
                style={inputStyle}
              >
                <option value="M-Pesa">M-Pesa</option>
                <option value="Airtel Money">Airtel Money</option>
                <option value="Tigo Pesa">Tigo Pesa</option>
                <option value="HaloPesa">HaloPesa</option>
                <option value="Bank">Bank Transfer</option>
              </select>

              <label style={labelStyle} htmlFor="transaction-reference">
                Transaction Reference
              </label>

              <input
                id="transaction-reference"
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder="Enter your transaction reference"
                style={inputStyle}
                required
              />

              <button
                type="submit"
                disabled={submitting}
                style={{
                  ...submitButtonStyle,
                  opacity: submitting ? 0.6 : 1,
                }}
              >
                {submitting ? "Submitting..." : "Submit Payment Reference"}
              </button>
            </form>
          </section>
        )}

        <section style={cardStyle}>
          <h2 style={{ marginTop: 0 }}>Payment History</h2>

          {moviePayments.length === 0 ? (
            <p style={{ color: "#999" }}>
              No payments submitted for this movie.
            </p>
          ) : (
            moviePayments.map((payment) => (
              <div
                key={payment.id}
                style={{
                  borderTop: "1px solid #333",
                  padding: "13px 0",
                }}
              >
                <strong>{formatMoney(payment.amount)}</strong>
                <p style={{ color: "#aaa", fontSize: "13px" }}>
                  {payment.payment_method} · {payment.transaction_reference}
                </p>
                <span
                  style={{
                    color:
                      payment.status === "verified"
                        ? "#70d6a1"
                        : payment.status === "failed"
                          ? "#ff8585"
                          : "#e3b64e",
                    fontSize: "13px",
                  }}
                >
                  {payment.status.toUpperCase()}
                </span>
              </div>
            ))
          )}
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

const cardStyle = {
  background: "#191919",
  border: "1px solid #303030",
  borderRadius: "10px",
  padding: "22px",
  marginTop: "22px",
};

const linkStyle = {
  color: "#e3b64e",
  textDecoration: "none",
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
  boxSizing: "border-box" as const,
  background: "#101010",
  border: "1px solid #444",
  borderRadius: "6px",
  color: "#fff",
  fontSize: "14px",
};

const submitButtonStyle = {
  marginTop: "22px",
  padding: "13px 20px",
  background: "#d4a63f",
  color: "#111",
  border: "none",
  borderRadius: "6px",
  fontWeight: 700,
  cursor: "pointer",
};

const buttonLinkStyle = {
  display: "inline-block",
  background: "#d4a63f",
  color: "#111",
  padding: "12px 20px",
  borderRadius: "6px",
  textDecoration: "none",
  fontWeight: 700,
};

const errorStyle = {
  background: "#421f25",
  color: "#ffb5bd",
  padding: "13px",
  borderRadius: "7px",
  marginTop: "18px",
};

const successStyle = {
  background: "#193528",
  color: "#8ce0b0",
  padding: "13px",
  borderRadius: "7px",
  marginTop: "18px",
};

export default MoviePayment;
