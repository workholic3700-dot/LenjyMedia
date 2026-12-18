import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

const API_URL = "/api";

interface Category {
  id: number;
  name: string;
  description: string | null;
  created_at?: string;
}

function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/categories`, {
        credentials: "include",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load categories.");
      }

      setCategories(data.categories || []);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load categories.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setEditingId(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Category name is required.");
      return;
    }

    try {
      setSaving(true);

      const url = editingId
        ? `${API_URL}/categories/${editingId}`
        : `${API_URL}/categories`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save category.");
      }

      setSuccess(
        editingId
          ? "Category updated successfully."
          : "Category created successfully.",
      );

      resetForm();
      await fetchCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save category.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (category: Category) => {
    setEditingId(category.id);
    setName(category.name);
    setDescription(category.description || "");
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (category: Category) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/categories/${category.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete category.");
      }

      setSuccess("Category deleted successfully.");
      await fetchCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete category.",
      );
    }
  };

  const cardStyle = {
    background: "#191919",
    border: "1px solid #303030",
    borderRadius: "10px",
    padding: "22px",
  };

  const inputStyle = {
    width: "100%",
    padding: "12px",
    background: "#101010",
    border: "1px solid #444",
    borderRadius: "6px",
    color: "#fff",
    fontSize: "14px",
    boxSizing: "border-box" as const,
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
            to="/admin/payments"
            style={{ color: "#aaa", textDecoration: "none" }}
          >
            Payments
          </Link>
        </nav>
      </header>

      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "30px" }}>
        <div style={{ marginBottom: "30px" }}>
          <h1 style={{ margin: 0, fontSize: "28px" }}>Category Management</h1>
          <p style={{ color: "#999", fontSize: "14px" }}>
            Organize your movie library into categories.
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

        <section style={{ ...cardStyle, marginBottom: "25px" }}>
          <h2 style={{ fontSize: "19px", marginTop: 0 }}>
            {editingId ? "Edit Category" : "Add New Category"}
          </h2>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "17px" }}>
              <label
                htmlFor="category-name"
                style={{
                  display: "block",
                  marginBottom: "8px",
                  color: "#ccc",
                  fontSize: "13px",
                }}
              >
                Category Name
              </label>

              <input
                id="category-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Action, Comedy, Drama"
                style={inputStyle}
                required
              />
            </div>

            <div style={{ marginBottom: "18px" }}>
              <label
                htmlFor="category-description"
                style={{
                  display: "block",
                  marginBottom: "8px",
                  color: "#ccc",
                  fontSize: "13px",
                }}
              >
                Description
              </label>

              <textarea
                id="category-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe this movie category..."
                rows={3}
                style={{
                  ...inputStyle,
                  resize: "vertical",
                  fontFamily: "inherit",
                }}
              />
            </div>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="submit"
                disabled={saving}
                style={{
                  background: "#d4a63f",
                  color: "#111",
                  border: "none",
                  borderRadius: "6px",
                  padding: "12px 22px",
                  fontWeight: 700,
                  cursor: saving ? "wait" : "pointer",
                }}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Category"
                    : "Create Category"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  style={{
                    background: "#333",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "12px 22px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section style={cardStyle}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              marginBottom: "20px",
            }}
          >
            <h2 style={{ fontSize: "19px", margin: 0 }}>Existing Categories</h2>
            <span style={{ color: "#d4a63f", fontSize: "13px" }}>
              {categories.length} categories
            </span>
          </div>

          {loading ? (
            <p style={{ color: "#999" }}>Loading categories...</p>
          ) : categories.length === 0 ? (
            <p style={{ color: "#999" }}>
              No categories yet. Create your first category above.
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  minWidth: "550px",
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr style={{ color: "#d4a63f" }}>
                    <th style={{ padding: "13px" }}>Name</th>
                    <th style={{ padding: "13px" }}>Description</th>
                    <th style={{ padding: "13px" }}>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {categories.map((category) => (
                    <tr key={category.id}>
                      <td
                        style={{
                          padding: "13px",
                          borderTop: "1px solid #333",
                          fontWeight: 600,
                        }}
                      >
                        {category.name}
                      </td>

                      <td
                        style={{
                          padding: "13px",
                          borderTop: "1px solid #333",
                          color: "#aaa",
                        }}
                      >
                        {category.description || "No description"}
                      </td>

                      <td
                        style={{
                          padding: "13px",
                          borderTop: "1px solid #333",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleEdit(category)}
                          style={{
                            background: "transparent",
                            color: "#e3b64e",
                            border: "1px solid #80652e",
                            borderRadius: "5px",
                            padding: "7px 11px",
                            marginRight: "7px",
                            cursor: "pointer",
                          }}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(category)}
                          style={{
                            background: "transparent",
                            color: "#ff8585",
                            border: "1px solid #733b3b",
                            borderRadius: "5px",
                            padding: "7px 11px",
                            cursor: "pointer",
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminCategories;
