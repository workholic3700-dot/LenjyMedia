import { useCallback, useEffect, useState, type FormEvent } from "react";

const API_URL = "/api";

interface Movie {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  category_id: number | null;
  category_name?: string | null;
  release_year: number | null;
  duration_minutes: number | null;
  poster_key: string | null;
  video_key: string | null;
  access_type: "free" | "premium";
  price: string | number;
  status: "published" | "draft";
}

interface Category {
  id: number;
  name: string;
}

interface MovieForm {
  title: string;
  description: string;
  category_id: string;
  release_year: string;
  duration_minutes: string;
  access_type: "free" | "premium";
  price: string;
  status: "published" | "draft";
  poster: File | null;
}

const emptyForm: MovieForm = {
  title: "",
  description: "",
  category_id: "",
  release_year: "",
  duration_minutes: "",
  access_type: "free",
  price: "0",
  status: "draft",
  poster: null,
};

function AdminMovies() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<MovieForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load movies.");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/categories`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load categories.");
      }

      setCategories(data.categories || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load categories.",
      );
    }
  }, []);

  useEffect(() => {
    fetchMovies();
    fetchCategories();
  }, [fetchMovies, fetchCategories]);

  const updateField = (field: keyof MovieForm, value: string | File | null) => {
    setForm((previous) => {
      const updated = { ...previous, [field]: value };

      if (field === "access_type" && value === "free") {
        updated.price = "0";
      }

      return updated;
    });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.title.trim()) {
      setError("Movie title is required.");
      return;
    }

    const price = Number(form.price);

    if (!Number.isFinite(price) || price < 0) {
      setError("Enter a valid movie price.");
      return;
    }

    if (form.access_type === "free" && price !== 0) {
      setError("Free movies must have a price of zero.");
      return;
    }

    const body = new FormData();

    body.append("title", form.title.trim());
    body.append("description", form.description);
    body.append("category_id", form.category_id);
    body.append("release_year", form.release_year);
    body.append("duration_minutes", form.duration_minutes);
    body.append("access_type", form.access_type);
    body.append("price", String(price));
    body.append("status", form.status);

    if (form.poster) {
      body.append("poster", form.poster);
    }

    try {
      setSaving(true);

      const url = editingId
        ? `${API_URL}/movies/${editingId}`
        : `${API_URL}/movies`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        credentials: "include",
        body,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save movie.");
      }

      setSuccess(
        editingId ? "Movie updated successfully!" : "Movie added successfully!",
      );

      resetForm();
      await fetchMovies();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save movie.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (movie: Movie) => {
    setEditingId(movie.id);

    setForm({
      title: movie.title || "",
      description: movie.description || "",
      category_id: movie.category_id ? String(movie.category_id) : "",
      release_year: movie.release_year ? String(movie.release_year) : "",
      duration_minutes: movie.duration_minutes
        ? String(movie.duration_minutes)
        : "",
      access_type: movie.access_type,
      price: String(movie.price ?? 0),
      status: movie.status,
      poster: null,
    });

    setError("");
    setSuccess("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (movie: Movie) => {
    if (!window.confirm(`Are you sure you want to delete "${movie.title}"?`)) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/movies/${movie.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete movie.");
      }

      setSuccess("Movie deleted successfully.");
      await fetchMovies();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete movie.");
    }
  };

  const getPosterUrl = (posterKey: string | null) => {
    if (!posterKey) return "";

    const filename = posterKey.replace(/^posters[\\/]/, "");

    return `/uploads/posters/${encodeURIComponent(filename)}`;
  };

  const formatMoney = (amount: number | string) =>
    new Intl.NumberFormat("en-TZ", {
      style: "currency",
      currency: "TZS",
      maximumFractionDigits: 0,
    }).format(Number(amount));

  const filteredMovies = movies.filter((movie) =>
    movie.title.toLowerCase().includes(search.toLowerCase()),
  );

  const cardStyle = {
    background: "#191919",
    border: "1px solid #303030",
    borderRadius: "10px",
    padding: "20px",
  };

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box" as const,
    background: "#252525",
    color: "#fff",
    border: "1px solid #444",
    borderRadius: "6px",
    padding: "12px",
    marginTop: "7px",
  };

  const labelStyle = {
    display: "block",
    color: "#ccc",
    fontSize: "13px",
    marginBottom: "16px",
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#101010",
        color: "#fff",
        padding: "30px",
      }}
    >
      <div style={{ maxWidth: "1300px", margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "25px",
          }}
        >
          <div>
            <h1 style={{ margin: 0 }}>Movie Management</h1>
            <p style={{ color: "#999" }}>
              Add, edit, publish and manage your movie library.
            </p>
          </div>

          <button
            onClick={fetchMovies}
            disabled={loading}
            style={{
              background: "#d4a63f",
              color: "#111",
              border: 0,
              padding: "11px 17px",
              borderRadius: "6px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Refresh Movies
          </button>
        </header>

        {error && (
          <div
            style={{
              background: "#421f25",
              color: "#ffb5bd",
              padding: "13px",
              borderRadius: "6px",
              marginBottom: "15px",
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            style={{
              background: "#173b2c",
              color: "#70d6a1",
              padding: "13px",
              borderRadius: "6px",
              marginBottom: "15px",
            }}
          >
            {success}
          </div>
        )}

        {/* ADD / EDIT MOVIE FORM */}
        <section style={{ ...cardStyle, marginBottom: "30px" }}>
          <h2 style={{ marginTop: 0 }}>
            {editingId ? "Edit Movie" : "Add New Movie"}
          </h2>

          <form onSubmit={handleSubmit}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                gap: "16px",
              }}
            >
              <label style={labelStyle}>
                Movie Title *
                <input
                  required
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  style={inputStyle}
                  placeholder="Enter movie title"
                />
              </label>

              <label style={labelStyle}>
                Category
                <select
                  value={form.category_id}
                  onChange={(e) => updateField("category_id", e.target.value)}
                  style={inputStyle}
                >
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <label style={labelStyle}>
                Release Year
                <input
                  type="number"
                  min="1888"
                  max="2100"
                  value={form.release_year}
                  onChange={(e) => updateField("release_year", e.target.value)}
                  style={inputStyle}
                  placeholder="2026"
                />
              </label>

              <label style={labelStyle}>
                Duration (minutes)
                <input
                  type="number"
                  min="1"
                  value={form.duration_minutes}
                  onChange={(e) =>
                    updateField("duration_minutes", e.target.value)
                  }
                  style={inputStyle}
                  placeholder="120"
                />
              </label>

              <label style={labelStyle}>
                Access Type
                <select
                  value={form.access_type}
                  onChange={(e) =>
                    updateField(
                      "access_type",
                      e.target.value as "free" | "premium",
                    )
                  }
                  style={inputStyle}
                >
                  <option value="free">Free</option>
                  <option value="premium">Premium</option>
                </select>
              </label>

              <label style={labelStyle}>
                Price (TZS)
                <input
                  type="number"
                  min="0"
                  step="100"
                  disabled={form.access_type === "free"}
                  value={form.price}
                  onChange={(e) => updateField("price", e.target.value)}
                  style={{
                    ...inputStyle,
                    opacity: form.access_type === "free" ? 0.5 : 1,
                  }}
                />
              </label>

              <label style={labelStyle}>
                Publication Status
                <select
                  value={form.status}
                  onChange={(e) =>
                    updateField(
                      "status",
                      e.target.value as "published" | "draft",
                    )
                  }
                  style={inputStyle}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </label>

              <label style={labelStyle}>
                Movie Poster
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    updateField("poster", e.target.files?.[0] || null)
                  }
                  style={inputStyle}
                />
                <small style={{ color: "#888" }}>
                  JPG, PNG or WEBP. Maximum 5 MB.
                </small>
              </label>
            </div>

            <label style={labelStyle}>
              Movie Description
              <textarea
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                rows={4}
                style={{
                  ...inputStyle,
                  resize: "vertical",
                }}
                placeholder="Write a description of this movie..."
              />
            </label>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="submit"
                disabled={saving}
                style={{
                  background: "#d4a63f",
                  color: "#111",
                  border: 0,
                  padding: "12px 22px",
                  borderRadius: "6px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Movie"
                    : "Add Movie"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  style={{
                    background: "#333",
                    color: "#fff",
                    border: 0,
                    padding: "12px 22px",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  Cancel Editing
                </button>
              )}
            </div>
          </form>
        </section>

        {/* MOVIE LIST */}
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
            <h2 style={{ margin: 0 }}>Movie Library ({movies.length})</h2>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search movies..."
              style={{
                background: "#252525",
                color: "#fff",
                border: "1px solid #444",
                borderRadius: "6px",
                padding: "11px",
                width: "240px",
              }}
            />
          </div>

          {loading ? (
            <p style={{ color: "#aaa" }}>Loading movies...</p>
          ) : filteredMovies.length === 0 ? (
            <p style={{ color: "#aaa" }}>No movies found.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  minWidth: "850px",
                  borderCollapse: "collapse",
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr style={{ color: "#d4a63f" }}>
                    {[
                      "Poster",
                      "Movie",
                      "Category",
                      "Access",
                      "Price",
                      "Status",
                      "Video",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        style={{
                          padding: "13px 10px",
                          borderBottom: "1px solid #444",
                        }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredMovies.map((movie) => (
                    <tr key={movie.id}>
                      <td style={{ padding: "12px 10px" }}>
                        {movie.poster_key ? (
                          <img
                            src={getPosterUrl(movie.poster_key)}
                            alt={movie.title}
                            style={{
                              width: "55px",
                              height: "75px",
                              objectFit: "cover",
                              borderRadius: "5px",
                            }}
                          />
                        ) : (
                          <span style={{ color: "#777" }}>No poster</span>
                        )}
                      </td>

                      <td style={{ padding: "12px 10px" }}>
                        <strong>{movie.title}</strong>
                        <br />
                        <small style={{ color: "#888" }}>
                          {movie.release_year || "Year unavailable"}
                        </small>
                      </td>

                      <td style={{ padding: "12px 10px" }}>
                        {movie.category_name || "Uncategorized"}
                      </td>

                      <td style={{ padding: "12px 10px" }}>
                        {movie.access_type.toUpperCase()}
                      </td>

                      <td style={{ padding: "12px 10px" }}>
                        {formatMoney(movie.price)}
                      </td>

                      <td style={{ padding: "12px 10px" }}>
                        {movie.status.toUpperCase()}
                      </td>

                      <td style={{ padding: "12px 10px" }}>
                        {movie.video_key ? "Uploaded" : "Missing"}
                      </td>

                      <td style={{ padding: "12px 10px" }}>
                        <div style={{ display: "flex", gap: "7px" }}>
                          <button
                            onClick={() => handleEdit(movie)}
                            style={{
                              background: "#34465e",
                              color: "#fff",
                              border: 0,
                              padding: "8px 11px",
                              borderRadius: "5px",
                              cursor: "pointer",
                            }}
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(movie)}
                            style={{
                              background: "#8b3038",
                              color: "#fff",
                              border: 0,
                              padding: "8px 11px",
                              borderRadius: "5px",
                              cursor: "pointer",
                            }}
                          >
                            Delete
                          </button>
                        </div>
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

export default AdminMovies;
