import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

const API_URL = "/api";

interface Movie {
  id: number;
  title: string;
  status: string;
  access_type: string;
  video_key: string | null;
  poster_key: string | null;
}

function AdminVideos() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingId, setUploadingId] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedMovieRef = useRef<number | null>(null);

  const fetchMovies = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/movies/admin/all`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load movies.");
      }

      setMovies(data.movies || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load movies.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMovies();
  }, [fetchMovies]);

  const openFilePicker = (movieId: number) => {
    selectedMovieRef.current = movieId;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    const movieId = selectedMovieRef.current;

    if (!file || !movieId) return;

    const allowedTypes = ["video/mp4", "video/webm", "video/quicktime"];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select an MP4, WebM, or MOV video file.");
      return;
    }

    setError("");
    setSuccess("");
    setUploadingId(movieId);
    setProgress(0);

    const formData = new FormData();
    formData.append("video", file);

    const xhr = new XMLHttpRequest();

    xhr.open("POST", `${API_URL}/videos/${movieId}/upload`);
    xhr.withCredentials = true;

    xhr.upload.onprogress = (progressEvent) => {
      if (progressEvent.lengthComputable) {
        setProgress(
          Math.round((progressEvent.loaded / progressEvent.total) * 100),
        );
      }
    };

    xhr.onload = async () => {
      let data: { success?: boolean; message?: string } = {};

      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = {};
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        setSuccess(data.message || "Video uploaded successfully.");
        setProgress(100);
        await fetchMovies();
      } else {
        setError(data.message || "Video upload failed.");
      }

      setUploadingId(null);
    };

    xhr.onerror = () => {
      setError("Network error. Video upload failed.");
      setUploadingId(null);
    };

    xhr.onabort = () => {
      setError("Video upload was cancelled.");
      setUploadingId(null);
    };

    xhr.send(formData);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#101010",
        color: "#fff",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <header
        style={{
          background: "#171717",
          borderBottom: "1px solid #303030",
          padding: "20px 30px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "15px",
        }}
      >
        <Link
          to="/admin"
          style={{
            color: "#d4a63f",
            fontWeight: 800,
            fontSize: "22px",
            textDecoration: "none",
          }}
        >
          LENJYMEDIA
        </Link>

        <nav style={{ display: "flex", gap: "18px", flexWrap: "wrap" }}>
          <Link to="/admin" style={{ color: "#aaa", textDecoration: "none" }}>
            Overview
          </Link>
          <Link
            to="/admin/movies"
            style={{ color: "#aaa", textDecoration: "none" }}
          >
            Movies
          </Link>
          <Link
            to="/admin/categories"
            style={{ color: "#aaa", textDecoration: "none" }}
          >
            Categories
          </Link>
          <Link
            to="/admin/payments"
            style={{ color: "#aaa", textDecoration: "none" }}
          >
            Payments
          </Link>
        </nav>
      </header>

      <main style={{ maxWidth: "1150px", margin: "0 auto", padding: "30px" }}>
        <div style={{ marginBottom: "28px" }}>
          <h1 style={{ fontSize: "28px", margin: 0 }}>Video Management</h1>
          <p style={{ color: "#999", fontSize: "14px" }}>
            Upload and manage movie video files.
          </p>
        </div>

        {error && (
          <div
            style={{
              background: "#421f25",
              color: "#ffb5bd",
              padding: "13px",
              borderRadius: "7px",
              marginBottom: "18px",
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            style={{
              background: "#193528",
              color: "#8ce0b0",
              padding: "13px",
              borderRadius: "7px",
              marginBottom: "18px",
            }}
          >
            {success}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
          onChange={handleFileChange}
          style={{ display: "none" }}
        />

        <section
          style={{
            background: "#191919",
            border: "1px solid #303030",
            borderRadius: "10px",
            padding: "22px",
          }}
        >
          <h2 style={{ fontSize: "19px", marginTop: 0 }}>Movie Videos</h2>

          {loading ? (
            <p style={{ color: "#999" }}>Loading movies...</p>
          ) : movies.length === 0 ? (
            <p style={{ color: "#999" }}>
              No movies found. Add a movie before uploading its video.
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  minWidth: "650px",
                  borderCollapse: "collapse",
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr style={{ color: "#d4a63f" }}>
                    <th style={{ padding: "13px" }}>Movie</th>
                    <th style={{ padding: "13px" }}>Access</th>
                    <th style={{ padding: "13px" }}>Status</th>
                    <th style={{ padding: "13px" }}>Video</th>
                    <th style={{ padding: "13px" }}>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {movies.map((movie) => (
                    <tr key={movie.id}>
                      <td
                        style={{ padding: "13px", borderTop: "1px solid #333" }}
                      >
                        <strong>{movie.title}</strong>
                      </td>

                      <td
                        style={{ padding: "13px", borderTop: "1px solid #333" }}
                      >
                        {movie.access_type.toUpperCase()}
                      </td>

                      <td
                        style={{ padding: "13px", borderTop: "1px solid #333" }}
                      >
                        {movie.status.toUpperCase()}
                      </td>

                      <td
                        style={{ padding: "13px", borderTop: "1px solid #333" }}
                      >
                        {movie.video_key ? (
                          <span style={{ color: "#70d6a1" }}>Uploaded</span>
                        ) : (
                          <span style={{ color: "#f0b85c" }}>Missing</span>
                        )}
                      </td>

                      <td
                        style={{ padding: "13px", borderTop: "1px solid #333" }}
                      >
                        <button
                          type="button"
                          disabled={uploadingId !== null}
                          onClick={() => openFilePicker(movie.id)}
                          style={{
                            background: "#d4a63f",
                            color: "#111",
                            border: "none",
                            borderRadius: "5px",
                            padding: "9px 13px",
                            fontWeight: 700,
                            cursor:
                              uploadingId !== null ? "not-allowed" : "pointer",
                            opacity: uploadingId !== null ? 0.5 : 1,
                          }}
                        >
                          {uploadingId === movie.id
                            ? "Uploading..."
                            : movie.video_key
                              ? "Replace Video"
                              : "Upload Video"}
                        </button>

                        {uploadingId === movie.id && (
                          <div style={{ marginTop: "9px", width: "130px" }}>
                            <div
                              style={{
                                height: "6px",
                                background: "#333",
                                borderRadius: "5px",
                                overflow: "hidden",
                              }}
                            >
                              <div
                                style={{
                                  height: "100%",
                                  width: `${progress}%`,
                                  background: "#d4a63f",
                                  transition: "width 0.2s",
                                }}
                              />
                            </div>
                            <small style={{ color: "#aaa" }}>
                              {progress}% uploaded
                            </small>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p style={{ color: "#777", fontSize: "12px", marginTop: "18px" }}>
          Supported formats: MP4, WebM and MOV. Large uploads may take time
          depending on your internet connection.
        </p>
      </main>
    </div>
  );
}

export default AdminVideos;
