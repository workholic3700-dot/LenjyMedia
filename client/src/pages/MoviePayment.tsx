import { useCallback, useEffect, useState } from "react";
import {
  Link,
  useParams,
  useLocation,
  useSearchParams,
} from "react-router-dom";

const API_URL = "/api";

const MPESA_LIPA_NUMBER = "36710656";
const MPESA_BUSINESS_NAME = "LENJYMEDIA";
const WHATSAPP_NUMBER = "255629407392";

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
  status: string;
  created_at: string;
  selcom_order_id?: string | null;
  selcom_reference?: string | null;
  selcom_transaction_id?: string | null;
  settlo_payment_id?: string | null;
  settlo_reference?: string | null;
  settlo_phone?: string | null;
  settlo_network?: string | null;
  checkout_url?: string | null;
}

interface CheckoutResponse {
  success?: boolean;
  message?: string;
  payment_id?: number;
  settlo_payment_id?: string;
  reference?: string;
  payment_status?: string;
  status?: string;
  next_action?: {
    type?: string;
  } | null;
}

function normalizeTanzanianPhone(phone: string): string | null {
  let value = phone.trim().replace(/[\s-]/g, "");

  if (value.startsWith("0")) {
    value = `+255${value.substring(1)}`;
  } else if (value.startsWith("255")) {
    value = `+${value}`;
  }

  if (!/^\+255[67]\d{8}$/.test(value)) {
    return null;
  }

  return value;
}

function MoviePayment() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const showManualPayment = searchParams.get("method") === "manual";

  const [movie, setMovie] = useState<Movie | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);

  const loadPayments = useCallback(async () => {
    const response = await fetch(`${API_URL}/payments/my`, {
      credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load payment history.");
    }

    setPayments(data.payments || []);
  }, []);

  useEffect(() => {
    const loadPage = async () => {
      try {
        setLoading(true);
        setError("");

        const movieResponse = await fetch(`${API_URL}/movies/${id}`, {
          credentials: "include",
        });

        const movieData = await movieResponse.json();

        if (!movieResponse.ok) {
          throw new Error(movieData.message || "Unable to load movie.");
        }

        const movieRecord = movieData.movie || movieData;

        setMovie(movieRecord);

        if (movieRecord.access_type !== "premium") {
          setError("This movie does not require a premium purchase.");
        }

        await loadPayments();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load payment page.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadPage();
  }, [id, loadPayments]);

  const moviePayments = payments.filter(
    (payment) => payment.movie_id === Number(id),
  );

  const latestPayment = moviePayments[0];

  // Automatically check pending Settlo payments.
  useEffect(() => {
    if (
      latestPayment?.status !== "pending" ||
      latestPayment.payment_method !== "Settlo"
    ) {
      return;
    }

    const intervalId = window.setInterval(async () => {
      try {
        const response = await fetch(
          `${API_URL}/payments/${latestPayment.id}/status`,
          {
            credentials: "include",
          },
        );

        if (response.ok) {
          const data = await response.json();

          if (data.status === "verified") {
            setNotice("Payment confirmed! Your movie is now unlocked.");
          }

          if (data.status === "failed") {
            setNotice(
              "The previous payment did not complete. You can start a new payment.",
            );
          }
        }

        await loadPayments();
      } catch (err) {
        console.error("Payment status refresh error:", err);
      }
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [
    latestPayment?.id,
    latestPayment?.status,
    latestPayment?.payment_method,
    loadPayments,
  ]);

  const formatMoney = (amount: number | string) =>
    new Intl.NumberFormat("en-TZ", {
      style: "currency",
      currency: "TZS",
      maximumFractionDigits: 0,
    }).format(Number(amount));

  // OPTION 1: Settlo automatic mobile-money payment.
  const handleStartCheckout = async () => {
    setError("");
    setNotice("");

    if (!movie) return;

    const normalizedPhone = normalizeTanzanianPhone(phoneNumber);

    if (!normalizedPhone) {
      setError(
        "Enter a valid Tanzanian mobile number, for example 0712345678.",
      );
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
          phone: normalizedPhone,
        }),
      });

      const data = (await response.json()) as CheckoutResponse;

      if (!response.ok) {
        throw new Error(data.message || "Unable to start payment.");
      }

      if (data.status === "verified") {
        setNotice("Your payment is verified. You can now watch this movie.");
      } else if (data.next_action?.type === "await_mobile_prompt") {
        setNotice("Check your phone for a payment request.");
      } else {
        setNotice(
          `Payment created, but Settlo has not confirmed that a mobile-money prompt is ready. Status: ${data.payment_status || data.status || "pending"}.`,
        );
      }

      await loadPayments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start payment.");
    } finally {
      setSubmitting(false);
    }
  };

  // Copy M-Pesa Lipa number.
  const handleCopyNumber = async () => {
    setError("");

    try {
      await navigator.clipboard.writeText(MPESA_LIPA_NUMBER);

      setCopied(true);
      setNotice("M-Pesa Lipa number copied successfully.");

      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      setError("Unable to copy the number. Please copy 36710656 manually.");
    }
  };

  // Prepare WhatsApp confirmation message.
  const whatsappMessage = movie
    ? `Hello ${MPESA_BUSINESS_NAME}, I have made an M-Pesa Lipa kwa Simu payment for a movie on LenjyMedia.

Movie: ${movie.title}
Amount: ${formatMoney(movie.price)}
M-Pesa Lipa Number: ${MPESA_LIPA_NUMBER}

My M-Pesa transaction ID is: [ENTER YOUR TRANSACTION ID]

Please verify my payment and unlock my movie. Thank you.`
    : "";

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    whatsappMessage,
  )}`;

  const posterUrl = movie?.poster_key
    ? `/uploads/posters/${movie.poster_key.replace(/^posters\//, "")}`
    : null;

  // Lock phone number while a Settlo payment is pending.
  const phoneLocked =
    latestPayment?.status === "pending" &&
    latestPayment.payment_method === "Settlo";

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

  // DEDICATED LIPA KWA SIMU PAGE.
  if (showManualPayment) {
    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "750px", margin: "0 auto" }}>
          <Link to={location.pathname} style={linkStyle}>
            ← Back to payment options
          </Link>

          <h1 style={{ fontSize: "30px", marginTop: "25px" }}>Lipa kwa Simu</h1>

          <p style={{ color: "#999", lineHeight: 1.7 }}>
            Complete your M-Pesa payment using the LenjyMedia business number.
          </p>

          {error && <div style={errorStyle}>{error}</div>}
          {notice && <div style={noticeStyle}>{notice}</div>}

          <section style={manualPaymentCardStyle}>
            <h2 style={{ color: "#70d6a1", marginTop: 0 }}>
              M-Pesa Payment Details
            </h2>

            <div style={mpesaDetailsStyle}>
              <p style={detailLabelStyle}>M-Pesa Lipa Number</p>

              <h1 style={lipaNumberStyle}>{MPESA_LIPA_NUMBER}</h1>

              <button
                type="button"
                onClick={handleCopyNumber}
                style={copyButtonStyle}
              >
                {copied ? "✓ Number Copied" : "Copy Number"}
              </button>

              <div style={detailDividerStyle} />

              <p style={detailLabelStyle}>Business / Account Name</p>
              <h3>{MPESA_BUSINESS_NAME}</h3>

              <p style={detailLabelStyle}>Movie</p>
              <h3>{movie.title}</h3>

              <p style={detailLabelStyle}>Amount to Pay</p>
              <h2 style={{ color: "#e3b64e" }}>{formatMoney(movie.price)}</h2>
            </div>

            <div style={instructionsStyle}>
              <h3 style={{ marginTop: 0 }}>How to pay</h3>

              <ol
                style={{
                  color: "#ccc",
                  lineHeight: 1.9,
                  paddingLeft: 22,
                }}
              >
                <li>Open M-Pesa on your phone.</li>
                <li>Select Lipa kwa Simu.</li>
                <li>Select the option to enter a business number.</li>
                <li>Enter Lipa number 36710656.</li>
                <li>Confirm the business name is LENJYMEDIA.</li>
                <li>Enter the exact movie amount shown above.</li>
                <li>Complete payment using your M-Pesa PIN.</li>
              </ol>
            </div>

            <div style={whatsappBoxStyle}>
              <h3 style={{ color: "#70d6a1", marginTop: 0 }}>
                After making your payment
              </h3>

              <p style={{ color: "#ccc", lineHeight: 1.7 }}>
                Send your M-Pesa transaction ID to LenjyMedia on WhatsApp so
                your payment can be verified and your movie unlocked.
              </p>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={whatsappButtonStyle}
              >
                Send Payment Confirmation on WhatsApp
              </a>

              <p style={{ color: "#999", fontSize: "12px" }}>
                WhatsApp: +255 629 407 392
              </p>
            </div>

            <p style={manualWarningStyle}>
              Important: Your movie will only be unlocked after LenjyMedia
              verifies that the M-Pesa payment was received. Sending a WhatsApp
              message does not automatically confirm payment.
            </p>
          </section>
        </div>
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
          Complete your payment to unlock this premium movie.
        </p>

        {/* MOVIE INFORMATION */}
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
        {notice && <div style={noticeStyle}>{notice}</div>}

        {latestPayment?.status === "verified" ? (
          <section style={cardStyle}>
            <h2 style={{ color: "#70d6a1" }}>Purchase verified</h2>

            <p>Your payment has been verified. You can now watch this movie.</p>

            <Link to={`/watch/${movie.id}`} style={buttonLinkStyle}>
              Watch Movie
            </Link>
          </section>
        ) : (
          <>
            {/* OPTION 1: SETTLO MOBILE MONEY */}
            <section style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>Option 1: Pay with Mobile Money</h2>

              {latestPayment?.status === "pending" ? (
                <>
                  <h3 style={{ color: "#e3b64e" }}>Payment pending</h3>

                  <p style={{ color: "#bbb", lineHeight: 1.7 }}>
                    {latestPayment.payment_method === "Settlo"
                      ? "Check your phone for a payment request."
                      : "This payment is still pending. You can start a new mobile-money payment below."}
                  </p>

                  {latestPayment.selcom_order_id && (
                    <p>
                      Previous Selcom order:{" "}
                      <strong>{latestPayment.selcom_order_id}</strong>
                    </p>
                  )}

                  {latestPayment.payment_method === "Settlo" && (
                    <p style={{ color: "#999", fontSize: "13px" }}>
                      <span style={{ color: "#e3b64e" }}>●</span> Checking
                      payment status automatically...
                    </p>
                  )}
                </>
              ) : (
                <p style={{ color: "#bbb", lineHeight: 1.7 }}>
                  Enter the mobile-money number that should receive your payment
                  request. You can use your registered number or another valid
                  Tanzanian mobile number.
                </p>
              )}

              <div style={{ marginTop: "22px" }}>
                <label htmlFor="paymentPhone" style={labelStyle}>
                  Mobile Money Phone Number
                </label>

                <input
                  id="paymentPhone"
                  type="tel"
                  value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                  placeholder="0712345678"
                  disabled={phoneLocked || submitting}
                  autoComplete="off"
                  style={{
                    ...phoneInputStyle,
                    opacity: phoneLocked ? 0.65 : 1,
                    cursor: phoneLocked ? "not-allowed" : "text",
                  }}
                />

                <p style={{ color: "#888", fontSize: "12px", lineHeight: 1.6 }}>
                  Supported networks: Vodacom, Airtel, Mixx by Yas and HaloPesa.
                  {phoneLocked
                    ? " This number is locked while the current payment is pending."
                    : ""}
                </p>
              </div>

              <button
                type="button"
                onClick={handleStartCheckout}
                disabled={submitting || phoneLocked}
                style={{
                  ...submitButtonStyle,
                  opacity: submitting || phoneLocked ? 0.6 : 1,
                  cursor: submitting || phoneLocked ? "not-allowed" : "pointer",
                }}
              >
                {submitting ? "Processing Payment..." : "Pay with Mobile Money"}
              </button>
            </section>

            {/* OPTION 2: DEDICATED LIPA KWA SIMU LINK */}
            <section style={manualPaymentCardStyle}>
              <h2 style={{ marginTop: 0, color: "#70d6a1" }}>
                Option 2: Lipa kwa Simu (M-Pesa)
              </h2>

              <p style={{ color: "#bbb", lineHeight: 1.7 }}>
                Prefer to pay manually? Open the M-Pesa payment details and
                follow the instructions.
              </p>

              <Link
                to={`${location.pathname}?method=manual`}
                style={lipaPageButtonStyle}
              >
                Lipa kwa Simu →
              </Link>
            </section>
          </>
        )}

        {/* PAYMENT HISTORY */}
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
                  {payment.payment_method}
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

const manualPaymentCardStyle = {
  ...cardStyle,
  border: "1px solid #397354",
};

const linkStyle = {
  color: "#e3b64e",
  textDecoration: "none",
};

const labelStyle = {
  display: "block",
  color: "#e3b64e",
  fontSize: "14px",
  fontWeight: 700,
  marginBottom: "9px",
};

const phoneInputStyle = {
  width: "100%",
  boxSizing: "border-box" as const,
  background: "#101010",
  color: "#fff",
  border: "1px solid #555",
  borderRadius: "6px",
  padding: "14px",
  fontSize: "16px",
  outline: "none",
};

const submitButtonStyle = {
  marginTop: "12px",
  padding: "13px 20px",
  background: "#d4a63f",
  color: "#111",
  border: "none",
  borderRadius: "6px",
  fontWeight: 700,
  cursor: "pointer",
};

const lipaPageButtonStyle = {
  display: "inline-block",
  marginTop: "10px",
  padding: "13px 22px",
  background: "#70d6a1",
  color: "#101010",
  borderRadius: "6px",
  textDecoration: "none",
  fontWeight: 700,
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

const noticeStyle = {
  background: "#20352b",
  color: "#a9edc5",
  padding: "13px",
  borderRadius: "7px",
  marginTop: "18px",
};

const mpesaDetailsStyle = {
  background: "#101b15",
  border: "1px solid #397354",
  borderRadius: "9px",
  padding: "20px",
  marginTop: "20px",
};

const detailLabelStyle = {
  color: "#999",
  fontSize: "13px",
  marginBottom: "5px",
};

const lipaNumberStyle = {
  color: "#70d6a1",
  fontSize: "36px",
  letterSpacing: "3px",
  margin: "8px 0 15px",
};

const copyButtonStyle = {
  background: "#70d6a1",
  color: "#101010",
  border: "none",
  borderRadius: "6px",
  padding: "11px 18px",
  fontWeight: 700,
  cursor: "pointer",
};

const detailDividerStyle = {
  borderTop: "1px solid #30483a",
  margin: "20px 0",
};

const instructionsStyle = {
  background: "#202020",
  borderRadius: "8px",
  padding: "18px",
  marginTop: "18px",
};

const whatsappBoxStyle = {
  background: "#17291f",
  border: "1px solid #397354",
  borderRadius: "8px",
  padding: "18px",
  marginTop: "18px",
};

const whatsappButtonStyle = {
  display: "inline-block",
  background: "#25D366",
  color: "#071b0e",
  textDecoration: "none",
  padding: "13px 18px",
  borderRadius: "6px",
  fontWeight: 700,
  margin: "8px 0 12px",
};

const manualWarningStyle = {
  color: "#e3b64e",
  background: "#302817",
  borderRadius: "6px",
  padding: "13px",
  fontSize: "13px",
  lineHeight: 1.7,
  marginBottom: 0,
};

export default MoviePayment;
