import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import "./MovieDetails.css";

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
      <main className="movie-details-page">
        <div className="movie-message">
          <div className="movie-loading-label">LENJYMEDIA</div>
          <h2>Loading movie details...</h2>
          <p className="movie-muted">Preparing your movie experience.</p>
        </div>
      </main>
    );
  }

  if (error || !movie) {
    return (
      <main className="movie-details-page">
        <div className="movie-message">
          <h1>Movie Unavailable</h1>
          <p className="movie-muted">
            {error || "This movie could not be found."}
          </p>
          <Link to="/movies" className="movie-primary-button">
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
    <main className="movie-details-page">
      <div className="movie-details-container">
        <Link to="/movies" className="movie-back-link">
          ← Back to movies
        </Link>

        <section className="movie-details-hero">
          {/* Movie poster */}
          <div className="movie-poster-column">
            <div className="movie-poster-frame">
              {posterUrl ? (
                <img
                  src={posterUrl}
                  alt={movie.title}
                  className="movie-poster-image"
                />
              ) : (
                <div className="movie-no-poster">
                  <span className="movie-no-poster-icon">🎬</span>
                  <span>No poster available</span>
                </div>
              )}
            </div>

            <div
              className={`movie-access-badge ${
                isPremium ? "premium-badge" : "free-badge"
              }`}
            >
              {isPremium ? "★ PREMIUM MOVIE" : "✓ FREE MOVIE"}
            </div>
          </div>

          {/* Movie information */}
          <div className="movie-information">
            <p className="movie-eyebrow">LENJYMEDIA ORIGINAL COLLECTION</p>

            <h1 className="movie-title">{movie.title}</h1>

            <div className="movie-metadata">
              {movie.release_year && <span>{movie.release_year}</span>}

              {movie.duration_minutes && (
                <span>{movie.duration_minutes} minutes</span>
              )}

              {movie.category_name && <span>{movie.category_name}</span>}
            </div>

            <div className="movie-divider" />

            <h2 className="movie-about-heading">About this movie</h2>

            <p className="movie-description">
              {movie.description || "No movie description available."}
            </p>

            {/* Purchase / Watch section */}
            <div className="movie-purchase-panel">
              {isPremium ? (
                <>
                  <p className="movie-price-label">MOVIE ACCESS PRICE</p>

                  <h2 className="movie-premium-price">
                    {formatMoney(movie.price)}
                  </h2>

                  <p className="movie-price-description">
                    Purchase access to this movie and enjoy watching it on
                    LenjyMedia.
                  </p>

                  <Link
                    to={`/movies/${movie.id}/payment`}
                    className="movie-primary-button"
                  >
                    Purchase Movie <span>→</span>
                  </Link>
                </>
              ) : (
                <>
                  <p className="movie-price-label">MOVIE ACCESS</p>

                  <h2 className="movie-free-price">Free to Watch</h2>

                  <p className="movie-price-description">
                    This movie is available at no cost. Sign in to start
                    watching.
                  </p>

                  <Link
                    to={`/watch/${movie.id}`}
                    className="movie-primary-button"
                  >
                    ▶ Watch Movie
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Bottom section */}
        <section className="movie-bottom-section">
          <div>
            <h3 className="movie-bottom-heading">
              Your entertainment starts here.
            </h3>

            <p className="movie-muted">
              Discover more movies in the LenjyMedia collection.
            </p>
          </div>

          <Link to="/movies" className="movie-secondary-button">
            Explore More Movies →
          </Link>
        </section>
      </div>
    </main>
  );
}

export default MovieDetails;
