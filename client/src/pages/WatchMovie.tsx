import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_URL = "/api";

interface Movie {
  id: number;
  title: string;
  description: string | null;
  access_type: "free" | "premium";
  video_key: string | null;
  status: string;
}

function WatchMovie() {
  const { id } = useParams<{ id: string }>();
  const { customer, loading: authLoading } = useAuth();

  const [movie, setMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [accessError, setAccessError] = useState("");
  const [buffering, setBuffering] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const [playerKey, setPlayerKey] = useState(0);

  useEffect(() => {
    if (authLoading) return;

    if (!customer) {
      setLoading(false);
      setMovie(null);
      return;
    }

    let cancelled = false;

    const fetchMovie = async () => {
      try {
        setLoading(true);
        setError("");
        setAccessError("");
        setPlaybackError(false);

        const response = await fetch(`${API_URL}/movies/${id}`, {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load movie.");
        }

        const movieData: Movie = data.movie || data;

        if (cancelled) return;

        setMovie(movieData);

        const streamResponse = await fetch(`${API_URL}/videos/${id}/stream`, {
          method: "HEAD",
          credentials: "include",
        });

        if (cancelled) return;

        if (streamResponse.status === 401) {
          setAccessError("login");
        } else if (streamResponse.status === 403) {
          setAccessError("payment");
        } else if (streamResponse.status === 404) {
          setAccessError("missing");
        } else if (!streamResponse.ok) {
          setAccessError("unavailable");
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
  }, [id, customer, authLoading]);

  const retryPlayback = () => {
    setPlaybackError(false);
    setBuffering(false);
    setPlayerKey((previous) => previous + 1);
  };

  if (authLoading || loading) {
    return (
      <main style={pageStyle}>
        <div style={messageStyle}>
          <div style={spinnerStyle}>LOADING</div>
          <h2>Preparing your movie...</h2>
          <p style={mutedText}>
            Please wait while we prepare your streaming experience.
          </p>
        </div>
      </main>
    );
  }

  if (!customer) {
    return (
      <main style={pageStyle}>
        <div style={messageStyle}>
          <h1>Sign In Required</h1>
          <p>Please sign in to watch movies on LenjyMedia.</p>
          <Link to="/login" style={buttonStyle}>
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  if (error || !movie) {
    return (
      <main style={pageStyle}>
        <div style={messageStyle}>
          <h1>Movie Unavailable</h1>
          <p>{error || "This movie could not be found."}</p>
          <Link to="/movies" style={buttonStyle}>
            Browse Movies
          </Link>
        </div>
      </main>
    );
  }

  if (accessError === "login") {
    return (
      <main style={pageStyle}>
        <div style={messageStyle}>
          <h1>Sign In Required</h1>
          <p>Your session has expired. Please sign in again.</p>
          <Link to="/login" style={buttonStyle}>
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  if (accessError === "payment") {
    return (
      <main style={pageStyle}>
        <div style={messageStyle}>
          <h1>Premium Access Required</h1>
          <p>You need verified payment to watch this premium movie.</p>
          <Link to={`/movies/${movie.id}/payment`} style={buttonStyle}>
            Purchase Movie
          </Link>
        </div>
      </main>
    );
  }

  if (accessError === "missing") {
    return (
      <main style={pageStyle}>
        <div style={messageStyle}>
          <h1>Video Not Available</h1>
          <p>The movie video has not been uploaded yet.</p>
          <Link to={`/movies/${movie.id}`} style={buttonStyle}>
            Movie Details
          </Link>
        </div>
      </main>
    );
  }

  if (accessError === "unavailable") {
    return (
      <main style={pageStyle}>
        <div style={messageStyle}>
          <h1>Streaming Unavailable</h1>
          <p>We could not prepare this video. Please try again later.</p>
          <Link to={`/movies/${movie.id}`} style={buttonStyle}>
            Back to Movie
          </Link>
        </div>
      </main>
    );
  }

  const streamUrl = `${API_URL}/videos/${movie.id}/stream`;

  return (
    <main style={pageStyle}>
      <div style={contentStyle}>
        <Link to={`/movies/${movie.id}`} style={backLink}>
          ← Back to movie details
        </Link>

        <div style={titleContainer}>
          <div>
            <p style={eyebrowStyle}>NOW PLAYING</p>
            <h1 style={headingStyle}>{movie.title}</h1>
          </div>

          <span style={movieTypeStyle}>
            {movie.access_type === "premium" ? "PREMIUM" : "FREE"}
          </span>
        </div>

        <div style={playerContainer}>
          {!playbackError ? (
            <>
              <video
                key={playerKey}
                src={streamUrl}
                controls
                playsInline
                preload="metadata"
                onWaiting={() => setBuffering(true)}
                onPlaying={() => setBuffering(false)}
                onCanPlay={() => setBuffering(false)}
                onError={() => {
                  setBuffering(false);
                  setPlaybackError(true);
                }}
                style={videoStyle}
              >
                Your browser does not support HTML video playback.
              </video>

              {buffering && (
                <div style={bufferingStyle}>Buffering video...</div>
              )}
            </>
          ) : (
            <div style={playerErrorStyle}>
              <h2>Playback Error</h2>
              <p>
                We could not play this video. Check your connection and try
                again.
              </p>
              <button onClick={retryPlayback} style={buttonStyle}>
                Try Again
              </button>
            </div>
          )}
        </div>

        <section style={detailsStyle}>
          <h2 style={detailsHeading}>About this movie</h2>

          <p style={descriptionStyle}>
            {movie.description || "Enjoy watching this movie on LenjyMedia."}
          </p>

          <p style={accessLabelStyle}>
            {movie.access_type === "premium" ? "Premium movie" : "Free movie"}
          </p>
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
  maxWidth: "1150px",
  margin: "0 auto",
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

const spinnerStyle = {
  color: "#d4a63f",
  fontSize: "12px",
  fontWeight: 800,
  letterSpacing: "3px",
  marginBottom: "20px",
};

const mutedText = {
  color: "#999",
  lineHeight: 1.7,
};

const backLink = {
  color: "#d4a63f",
  textDecoration: "none",
  fontSize: "14px",
};

const titleContainer = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap" as const,
  gap: "15px",
  marginTop: "25px",
  marginBottom: "20px",
};

const eyebrowStyle = {
  color: "#d4a63f",
  fontSize: "11px",
  fontWeight: 800,
  letterSpacing: "2px",
  marginBottom: "8px",
};

const headingStyle = {
  fontSize: "28px",
  margin: 0,
};

const movieTypeStyle = {
  color: "#d4a63f",
  border: "1px solid #d4a63f",
  borderRadius: "4px",
  padding: "7px 12px",
  fontSize: "11px",
  fontWeight: 800,
};

const playerContainer = {
  width: "100%",
  position: "relative" as const,
  background: "#000",
  borderRadius: "10px",
  overflow: "hidden",
  border: "1px solid #333",
};

const videoStyle = {
  width: "100%",
  display: "block",
  maxHeight: "700px",
  aspectRatio: "16 / 9",
  background: "#000",
};

const bufferingStyle = {
  position: "absolute" as const,
  top: "15px",
  left: "15px",
  background: "#111",
  color: "#d4a63f",
  padding: "9px 13px",
  borderRadius: "5px",
  fontSize: "12px",
};

const playerErrorStyle = {
  minHeight: "350px",
  display: "flex",
  flexDirection: "column" as const,
  alignItems: "center",
  justifyContent: "center",
  textAlign: "center" as const,
  padding: "25px",
  color: "#fff",
};

const detailsStyle = {
  background: "#191919",
  border: "1px solid #303030",
  borderRadius: "8px",
  padding: "25px",
  marginTop: "22px",
};

const detailsHeading = {
  fontSize: "18px",
  marginTop: 0,
};

const descriptionStyle = {
  color: "#aaa",
  lineHeight: 1.8,
  fontSize: "14px",
};

const accessLabelStyle = {
  color: "#d4a63f",
  fontSize: "13px",
  fontWeight: 700,
};

const buttonStyle = {
  display: "inline-block",
  background: "#d4a63f",
  color: "#111",
  padding: "13px 22px",
  borderRadius: "6px",
  textDecoration: "none",
  fontWeight: 700,
  border: "none",
  cursor: "pointer",
  marginTop: "15px",
};

export default WatchMovie;
