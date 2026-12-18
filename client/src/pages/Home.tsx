import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL = "/api";

interface Movie {
  id: number;
  title: string;
  description: string | null;
  release_year: number | null;
  duration_minutes: number | null;
  poster_key: string | null;
  access_type: "free" | "premium";
  price: string | number;
  category_name?: string;
}

function Home() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchMovies = async () => {
      try {
        const response = await fetch(`${API_URL}/movies`, {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load movies.");
        }

        if (!cancelled) {
          setMovies(data.movies || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load movies.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchMovies();

    return () => {
      cancelled = true;
    };
  }, []);

  const featuredMovies = movies.slice(0, 4);
  const premiumCount = movies.filter(
    (movie) => movie.access_type === "premium",
  ).length;

  const posterUrl = (key: string | null) => {
    if (!key) return null;
    return `/uploads/posters/${key.replace(/^posters\//, "")}`;
  };

  const formatMoney = (amount: number | string) =>
    new Intl.NumberFormat("en-TZ", {
      style: "currency",
      currency: "TZS",
      maximumFractionDigits: 0,
    }).format(Number(amount));

  return (
    <main style={pageStyle}>
      <style>{`
        @media (max-width: 768px) {
          .hero-section {
            flex-direction: column !important;
            align-items: stretch !important;
            justify-content: center !important;
            min-height: auto !important;
            padding: 42px 6% !important;
          }
          .hero-decoration {
            position: relative !important;
            top: auto !important;
            right: auto !important;
            transform: none !important;
            width: 112px !important;
            height: 112px !important;
            margin: 0 auto 24px !important;
            flex: 0 0 auto;
          }
          .hero-decoration > div {
            width: 82% !important;
            height: 82% !important;
          }
        }
      `}</style>
      {/* HERO */}
      <section className="hero-section" style={heroStyle}>
        <div style={heroOverlay} />

        <div className="hero-decoration" style={heroDecoration}>
          <div style={decorationCircle}>
            <img
              src="/src/assets/logo.png"
              alt="LenjyMedia Logo"
              style={{
                width: "80%",
                height: "80%",
                objectFit: "contain",
              }}
            />
          </div>
        </div>

        <div style={heroContent}>
          <div style={heroBadge}>
            <span style={goldDot} />
            ENJOY YOUR DAY
          </div>

          <div style={heroButtons}>
            <Link to="/movies" style={primaryButton}>
              Explore Movies <span>→</span>
            </Link>

            <Link to="/register" style={secondaryButton}>
              Create Account
            </Link>
          </div>

          <div style={heroStats}>
            <div>
              <strong>{loading ? "—" : movies.length}</strong>
              <span>Available Movies</span>
            </div>

            <div style={statsDivider} />

            <div>
              <strong>{loading ? "—" : premiumCount}</strong>
              <span>Premium Movies</span>
            </div>

            <div style={statsDivider} />

            <div>
              <strong>24/7</strong>
              <span>Online Access</span>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED MOVIES */}
      <section style={featuredSection}>
        <div style={sectionHeader}>
          <div>
            <h2 style={sectionHeading}>Featured Movies</h2>
          </div>

          <Link to="/movies" style={viewAllStyle}>
            View All Movies →
          </Link>
        </div>

        {loading ? (
          <div style={messageStyle}>
            <p>Loading our movie collection...</p>
          </div>
        ) : error ? (
          <div style={messageStyle}>
            <h3>Unable to load movies</h3>
            <p>{error}</p>
          </div>
        ) : featuredMovies.length === 0 ? (
          <div style={emptyStyle}>
            <div style={emptyIcon}>🎬</div>
            <h3>Movies Coming Soon</h3>
            <p>Our movie collection is being prepared. Check back soon!</p>
          </div>
        ) : (
          <div style={movieGridStyle}>
            {featuredMovies.map((movie) => (
              <Link
                key={movie.id}
                to={`/movies/${movie.id}`}
                style={movieCardStyle}
              >
                <div style={posterContainer}>
                  {posterUrl(movie.poster_key) ? (
                    <img
                      src={posterUrl(movie.poster_key)!}
                      alt={movie.title}
                      style={posterStyle}
                      loading="lazy"
                    />
                  ) : (
                    <div style={noPosterStyle}>
                      <span>🎬</span>
                      NO POSTER
                    </div>
                  )}

                  <span
                    style={{
                      ...badgeStyle,
                      background:
                        movie.access_type === "premium" ? "#d4a63f" : "#23845b",
                    }}
                  >
                    {movie.access_type === "premium" ? "PREMIUM" : "FREE"}
                  </span>

                  <div style={posterOverlay}>
                    <span>VIEW MOVIE →</span>
                  </div>
                </div>

                <div style={movieInfoStyle}>
                  <h3 style={movieTitleStyle}>{movie.title}</h3>

                  <p style={metadataStyle}>
                    {movie.release_year || "Year unavailable"}
                    {movie.duration_minutes
                      ? ` • ${movie.duration_minutes} min`
                      : ""}
                  </p>

                  {movie.category_name && (
                    <p style={categoryStyle}>{movie.category_name}</p>
                  )}

                  <p style={descriptionStyle}>
                    {movie.description || "Discover this movie on LenjyMedia."}
                  </p>

                  <div style={movieFooter}>
                    <strong
                      style={{
                        color:
                          movie.access_type === "premium"
                            ? "#e3b64e"
                            : "#70d6a1",
                      }}
                    >
                      {movie.access_type === "premium"
                        ? formatMoney(movie.price)
                        : "Free to Watch"}
                    </strong>

                    <span style={cardArrow}>→</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div style={bottomButtonContainer}>
          <Link to="/movies" style={primaryButton}>
            Browse All Movies →
          </Link>
        </div>
      </section>

      {/* ACCESS OPTIONS */}
      <section style={accessSection}>
        <div style={accessIntro}>
          <p style={eyebrowStyle}>ENTERTAINMENT YOUR WAY</p>
          <h2 style={sectionHeading}>Choose How You Watch</h2>
          <p style={sectionSubtitle}>
            Enjoy free entertainment or unlock premium movies.
          </p>
        </div>

        <div style={accessGrid}>
          <div style={accessCard}>
            <div style={accessIcon}>▶</div>
            <p style={accessLabel}>NO PAYMENT REQUIRED</p>
            <h3>Free Movies</h3>
            <p style={accessDescription}>
              Explore available free movies and enjoy watching after signing in
              to your account.
            </p>
            <Link to="/movies" style={accessLink}>
              Explore Free Movies →
            </Link>
          </div>

          <div style={{ ...accessCard, borderColor: "#705624" }}>
            <div style={{ ...accessIcon, color: "#d4a63f" }}>★</div>
            <p style={accessLabel}>EXCLUSIVE ACCESS</p>
            <h3>Premium Movies</h3>
            <p style={accessDescription}>
              Purchase access to premium movies and watch after your payment has
              been verified.
            </p>
            <Link to="/movies" style={accessLink}>
              Explore Premium Movies →
            </Link>
          </div>
        </div>
      </section>

      {/* BENEFITS */}
      <section style={benefitsSection}>
        <div style={benefitsIntro}>
          <p style={eyebrowStyle}>THE LENJYMEDIA EXPERIENCE</p>
          <h2 style={sectionHeading}>Entertainment Made Simple</h2>
        </div>

        <div style={benefitsGrid}>
          <div style={benefitCard}>
            <span style={benefitIcon}>🎬</span>
            <h3>Discover Movies</h3>
            <p>
              Explore a growing collection of entertainment and discover new
              stories.
            </p>
          </div>

          <div style={benefitCard}>
            <span style={benefitIcon}>▶</span>
            <h3>Watch Online</h3>
            <p>
              Enjoy your movies directly from your internet-connected device.
            </p>
          </div>

          <div style={benefitCard}>
            <span style={benefitIcon}>🔒</span>
            <h3>Secure Access</h3>
            <p>Premium movies become available after payment verification.</p>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section style={ctaSection}>
        <p style={eyebrowStyle}>YOUR NEXT MOVIE IS WAITING</p>
        <h2 style={ctaHeading}>Ready to Start Watching?</h2>
        <p style={ctaDescription}>
          Join LenjyMedia and discover entertainment worth your time.
        </p>

        <div style={heroButtons}>
          <Link to="/movies" style={primaryButton}>
            Explore Movies →
          </Link>

          <Link to="/register" style={secondaryButton}>
            Join LenjyMedia
          </Link>
        </div>
      </section>
    </main>
  );
}

const pageStyle = {
  minHeight: "100vh",
  background: "#101010",
  color: "#fff",
  fontFamily: "Arial, sans-serif",
};

const heroStyle = {
  minHeight: "570px",
  position: "relative" as const,
  display: "flex",
  alignItems: "center",
  overflow: "hidden",
  padding: "75px 8%",
  background:
    "radial-gradient(circle at 80% 50%, #45351a 0%, #211b12 25%, #101010 65%)",
};

const heroOverlay = {
  position: "absolute" as const,
  inset: 0,
  background:
    "linear-gradient(90deg, #101010 0%, rgba(16,16,16,0.9) 48%, rgba(16,16,16,0.15) 100%)",
  pointerEvents: "none" as const,
};

const heroContent = {
  maxWidth: "720px",
  position: "relative" as const,
  zIndex: 2,
};

const heroBadge = {
  display: "inline-flex",
  alignItems: "center",
  gap: "9px",
  color: "#d4a63f",
  fontSize: "11px",
  fontWeight: 800,
  letterSpacing: "2px",
};

const goldDot = {
  width: "7px",
  height: "7px",
  background: "#d4a63f",
  borderRadius: "50%",
};

const heroButtons = {
  display: "flex",
  flexWrap: "wrap" as const,
  gap: "14px",
  marginTop: "30px",
};

const primaryButton = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "10px",
  background: "#d4a63f",
  color: "#111",
  padding: "14px 23px",
  borderRadius: "5px",
  textDecoration: "none",
  fontWeight: 800,
  fontSize: "13px",
};

const secondaryButton = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  border: "1px solid #d4a63f",
  color: "#d4a63f",
  padding: "13px 22px",
  borderRadius: "5px",
  textDecoration: "none",
  fontWeight: 700,
  fontSize: "13px",
};

const heroStats = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap" as const,
  gap: "22px",
  marginTop: "50px",
};

const statsDivider = {
  width: "1px",
  height: "35px",
  background: "#494033",
};

const heroDecoration = {
  position: "absolute" as const,
  right: "5%",
  top: "50%",
  transform: "translateY(-50%)",
  width: "clamp(90px, 20vw, 240px)",
  height: "clamp(90px, 20vw, 240px)",
  border: "1px solid rgba(212,166,63,0.18)",
  borderRadius: "50%",
  display: "grid",
  placeItems: "center",
  pointerEvents: "none" as const,
};

const decorationCircle = {
  width: "65%",
  height: "65%",
  border: "1px solid rgba(212,166,63,0.35)",
  borderRadius: "50%",
  display: "grid",
  placeItems: "center",
  background: "rgba(212,166,63,0.06)",
  overflow: "hidden",
};

const featuredSection = {
  padding: "70px 6%",
};

const sectionHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap" as const,
  gap: "20px",
  marginBottom: "30px",
};

const eyebrowStyle = {
  color: "#d4a63f",
  fontSize: "11px",
  fontWeight: 800,
  letterSpacing: "2px",
};

const sectionHeading = {
  fontSize: "clamp(24px, 4vw, 32px)",
  margin: "12px 0",
};

const sectionSubtitle = {
  color: "#999",
  fontSize: "13px",
  lineHeight: 1.7,
};

const viewAllStyle = {
  color: "#d4a63f",
  textDecoration: "none",
  fontSize: "13px",
};

const movieGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
  gap: "25px",
};

const movieCardStyle = {
  background: "#191919",
  border: "1px solid #303030",
  borderRadius: "9px",
  overflow: "hidden",
  textDecoration: "none",
  color: "#fff",
  minWidth: 0,
};

const posterContainer = {
  height: "300px",
  background: "#252525",
  position: "relative" as const,
  overflow: "hidden",
};

const posterStyle = {
  width: "100%",
  height: "100%",
  objectFit: "cover" as const,
  display: "block",
};

const noPosterStyle = {
  height: "100%",
  display: "flex",
  flexDirection: "column" as const,
  alignItems: "center",
  justifyContent: "center",
  gap: "12px",
  color: "#777",
  fontSize: "12px",
};

const badgeStyle = {
  position: "absolute" as const,
  top: "12px",
  left: "12px",
  padding: "7px 10px",
  borderRadius: "4px",
  color: "#111",
  fontSize: "10px",
  fontWeight: 800,
};

const posterOverlay = {
  position: "absolute" as const,
  bottom: 0,
  left: 0,
  right: 0,
  padding: "25px 12px 12px",
  background: "linear-gradient(transparent, rgba(0,0,0,0.85))",
  color: "#e3b64e",
  fontSize: "11px",
  fontWeight: 800,
};

const movieInfoStyle = {
  padding: "17px",
};

const movieTitleStyle = {
  fontSize: "17px",
  margin: "0 0 10px",
};

const metadataStyle = {
  color: "#999",
  fontSize: "12px",
};

const categoryStyle = {
  color: "#d4a63f",
  fontSize: "11px",
};

const descriptionStyle = {
  color: "#aaa",
  fontSize: "13px",
  lineHeight: 1.6,
  minHeight: "42px",
};

const movieFooter = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "10px",
  marginTop: "15px",
  fontSize: "12px",
};

const cardArrow = {
  color: "#d4a63f",
  fontSize: "18px",
};

const messageStyle = {
  color: "#aaa",
  textAlign: "center" as const,
  padding: "45px 15px",
};

const emptyStyle = {
  textAlign: "center" as const,
  background: "#191919",
  border: "1px solid #303030",
  borderRadius: "9px",
  padding: "50px 20px",
  color: "#aaa",
};

const emptyIcon = {
  fontSize: "35px",
};

const bottomButtonContainer = {
  textAlign: "center" as const,
  marginTop: "40px",
};

const accessSection = {
  padding: "65px 6%",
  background: "#171717",
};

const accessIntro = {
  textAlign: "center" as const,
  marginBottom: "35px",
};

const accessGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
  gap: "22px",
  maxWidth: "900px",
  margin: "0 auto",
};

const accessCard = {
  background: "#202020",
  border: "1px solid #353535",
  borderRadius: "10px",
  padding: "30px",
};

const accessIcon = {
  color: "#70d6a1",
  fontSize: "30px",
};

const accessLabel = {
  color: "#999",
  fontSize: "10px",
  fontWeight: 800,
  letterSpacing: "1.5px",
  marginTop: "20px",
};

const accessDescription = {
  color: "#aaa",
  fontSize: "13px",
  lineHeight: 1.8,
  minHeight: "70px",
};

const accessLink = {
  display: "inline-block",
  marginTop: "15px",
  color: "#d4a63f",
  textDecoration: "none",
  fontSize: "13px",
  fontWeight: 700,
};

const benefitsSection = {
  padding: "70px 6%",
  textAlign: "center" as const,
};

const benefitsIntro = {
  marginBottom: "35px",
};

const benefitsGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "20px",
  marginTop: "35px",
};

const benefitCard = {
  background: "#191919",
  padding: "30px 20px",
  borderRadius: "9px",
  border: "1px solid #333",
};

const benefitIcon = {
  fontSize: "30px",
};

const ctaSection = {
  padding: "70px 20px",
  background: "linear-gradient(120deg, #211b12, #151515)",
  borderTop: "1px solid #3a3020",
  textAlign: "center" as const,
};

const ctaHeading = {
  fontSize: "clamp(26px, 5vw, 38px)",
  margin: "15px 0",
};

const ctaDescription = {
  color: "#aaa",
  fontSize: "14px",
};

export default Home;
