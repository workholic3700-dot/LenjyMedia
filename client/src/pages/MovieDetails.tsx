import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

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
  status: string;
  category_name?: string;
}

function MovieDetails() {
  const { id } = useParams<{ id: string }>();

  const [movie, setMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchMovie = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/movies/${id}`, {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load movie.");
        }

        if (!cancelled) {
          setMovie(data.movie || data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load movie.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchMovie();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const formatMoney = (amount: number | string) =>
    new Intl.NumberFormat("en-TZ", {
      style: "currency",
      currency: "TZS",
      maximumFractionDigits: 0,
    }).format(Number(amount));

  if (loading) {
    return (
      <main style={pageStyle}>
        <div style={messageStyle}>
          <div style={loadingLabel}>LENJYMEDIA</div>
          <h2>Loading movie details...</h2>
          <p style={mutedStyle}>Preparing your movie experience.</p>
        </div>
      </main>
    );
  }

  if (error || !movie) {
    return (
      <main style={pageStyle}>
        <div style={messageStyle}>
          <h1>Movie Unavailable</h1>
          <p style={mutedStyle}>{error || "This movie could not be found."}</p>
          <Link to="/movies" style={buttonStyle}>
            Browse Movies
          </Link>
        </div>
      </main>
    );
  }

  const posterUrl = movie.poster_key
    ? `/uploads/posters/${movie.poster_key.replace(/^posters\//, "")}`
    : null;

  const isPremium = movie.access_type === "premium";

  return (
    <main style={pageStyle}>
      <div style={contentStyle}>
        <Link to="/movies" style={backLink}>
          ← Back to movies
        </Link>

        <section style={heroStyle}>
          <div style={posterColumn}>
            <div style={posterFrame}>
              {posterUrl ? (
                <img src={posterUrl} alt={movie.title} style={posterStyle} />
              ) : (
                <div style={noPosterStyle}>
                  <span style={{ fontSize: "42px" }}>🎬</span>
                  <span>No poster available</span>
                </div>
              )}
            </div>

            <div
              style={{
                ...accessBadge,
                color: isPremium ? "#e3b64e" : "#70d6a1",
                borderColor: isPremium ? "#8c6b27" : "#286b4c",
              }}
            >
              {isPremium ? "★ PREMIUM MOVIE" : "✓ FREE MOVIE"}
            </div>
          </div>

          <div style={informationStyle}>
            <p style={eyebrowStyle}>LENJYMEDIA ORIGINAL COLLECTION</p>

            <h1 style={titleStyle}>{movie.title}</h1>

            <div style={metadataStyle}>
              {movie.release_year && <span>{movie.release_year}</span>}

              {movie.duration_minutes && (
                <span>{movie.duration_minutes} minutes</span>
              )}

              {movie.category_name && <span>{movie.category_name}</span>}
            </div>

            <div style={dividerStyle} />

            <h2 style={aboutHeading}>About this movie</h2>

            <p style={descriptionStyle}>
              {movie.description || "No movie description available."}
            </p>

            <div style={purchasePanel}>
              {isPremium ? (
                <>
                  <p style={priceLabel}>MOVIE ACCESS PRICE</p>
                  <h2 style={premiumPrice}>{formatMoney(movie.price)}</h2>
                  <p style={priceDescription}>
                    Purchase access to this movie and enjoy watching it on
                    LenjyMedia.
                  </p>

                  <Link to={`/movies/${movie.id}/payment`} style={buttonStyle}>
                    Purchase Movie <span>→</span>
                  </Link>
                </>
              ) : (
                <>
                  <p style={priceLabel}>MOVIE ACCESS</p>
                  <h2 style={freePrice}>Free to Watch</h2>
                  <p style={priceDescription}>
                    This movie is available at no cost. Sign in to start
                    watching.
                  </p>

                  <Link to={`/watch/${movie.id}`} style={buttonStyle}>
                    ▶ Watch Movie
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>

        <section style={bottomSection}>
          <div>
            <h3 style={bottomHeading}>Your entertainment starts here.</h3>
            <p style={mutedStyle}>
              Discover more movies in the LenjyMedia collection.
            </p>
          </div>

          <Link to="/movies" style={secondaryButton}>
            Explore More Movies →
          </Link>
        </section>
      </div>
    </main>
  );
}

const pageStyle = {
  minHeight: "100vh",
  background: "#101010",
  color: "#fff",
  padding: "35px 20px 70px",
  fontFamily: "Arial, sans-serif",
};

const contentStyle = {
  maxWidth: "1150px",
  margin: "0 auto",
};

const backLink = {
  color: "#e3b64e",
  textDecoration: "none",
  fontSize: "14px",
};

const heroStyle = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 380px) minmax(0, 1fr)",
  gap: "clamp(25px, 5vw, 65px)",
  alignItems: "start",
  marginTop: "35px",
};

const posterColumn = {
  width: "100%",
};

const posterFrame = {
  width: "100%",
  aspectRatio: "2 / 3",
  maxHeight: "570px",
  background: "#202020",
  borderRadius: "12px",
  overflow: "hidden",
  border: "1px solid #353535",
  boxShadow: "0 20px 50px rgba(0,0,0,0.4)",
};

const posterStyle = {
  width: "100%",
  height: "100%",
  objectFit: "cover" as const,
  display: "block",
};

const noPosterStyle = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column" as const,
  alignItems: "center",
  justifyContent: "center",
  gap: "15px",
  color: "#888",
};

const accessBadge = {
  display: "inline-block",
  border: "1px solid",
  borderRadius: "5px",
  padding: "9px 13px",
  marginTop: "15px",
  fontSize: "11px",
  fontWeight: 800,
  letterSpacing: "1px",
};

const informationStyle = {
  minWidth: 0,
  paddingTop: "10px",
};

const eyebrowStyle = {
  color: "#d4a63f",
  fontSize: "11px",
  fontWeight: 800,
  letterSpacing: "2px",
  marginBottom: "15px",
};

const titleStyle = {
  fontSize: "clamp(30px, 5vw, 48px)",
  lineHeight: 1.15,
  margin: "0 0 20px",
  overflowWrap: "anywhere" as const,
};

const metadataStyle = {
  display: "flex",
  flexWrap: "wrap" as const,
  gap: "12px 22px",
  color: "#aaa",
  fontSize: "13px",
};

const dividerStyle = {
  height: "1px",
  background: "#333",
  margin: "25px 0",
};

const aboutHeading = {
  fontSize: "19px",
  marginBottom: "12px",
};

const descriptionStyle = {
  color: "#bbb",
  lineHeight: 1.9,
  fontSize: "14px",
  whiteSpace: "pre-wrap" as const,
};

const purchasePanel = {
  background: "#1b1b1b",
  border: "1px solid #383838",
  borderRadius: "10px",
  padding: "25px",
  marginTop: "30px",
};

const priceLabel = {
  color: "#999",
  fontSize: "10px",
  fontWeight: 800,
  letterSpacing: "1.5px",
  margin: "0 0 10px",
};

const premiumPrice = {
  color: "#e3b64e",
  fontSize: "30px",
  margin: "0 0 10px",
};

const freePrice = {
  color: "#70d6a1",
  fontSize: "27px",
  margin: "0 0 10px",
};

const priceDescription = {
  color: "#aaa",
  fontSize: "13px",
  lineHeight: 1.7,
  marginBottom: "20px",
};

const buttonStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "12px",
  background: "#d4a63f",
  color: "#111",
  padding: "15px 24px",
  borderRadius: "6px",
  textDecoration: "none",
  fontWeight: 800,
  fontSize: "14px",
};

const bottomSection = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  flexWrap: "wrap" as const,
  gap: "20px",
  borderTop: "1px solid #333",
  marginTop: "65px",
  paddingTop: "30px",
};

const bottomHeading = {
  fontSize: "18px",
  margin: "0 0 8px",
};

const mutedStyle = {
  color: "#999",
  fontSize: "13px",
  lineHeight: 1.7,
};

const secondaryButton = {
  color: "#d4a63f",
  border: "1px solid #715a29",
  borderRadius: "6px",
  padding: "12px 18px",
  textDecoration: "none",
  fontSize: "13px",
  fontWeight: 700,
};

const messageStyle = {
  maxWidth: "500px",
  margin: "100px auto",
  textAlign: "center" as const,
  background: "#191919",
  padding: "40px 25px",
  borderRadius: "10px",
  border: "1px solid #303030",
};

const loadingLabel = {
  color: "#d4a63f",
  fontSize: "12px",
  fontWeight: 800,
  letterSpacing: "3px",
  marginBottom: "20px",
};

export default MovieDetails;
