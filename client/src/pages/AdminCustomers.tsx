import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

const API_URL = "/api";

interface Customer {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  created_at: string;
}

function AdminCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(0);

  const fetchCustomers = useCallback(async (searchTerm = "") => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();

      if (searchTerm.trim()) {
        params.set("q", searchTerm.trim());
      }

      const response = await fetch(
        `${API_URL}/admin/customers?${params.toString()}`,
        {
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load customers.");
      }

      setCustomers(data.customers || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load customers.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    fetchCustomers(search);
  };

  const handleReset = () => {
    setSearch("");
    fetchCustomers("");
  };

  const formatDate = (date: string) => {
    if (!date) return "Unknown";

    return new Date(date).toLocaleDateString("en-TZ", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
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

        <nav style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
          <Link to="/admin" style={navStyle}>
            Overview
          </Link>
          <Link to="/admin/movies" style={navStyle}>
            Movies
          </Link>
          <Link to="/admin/categories" style={navStyle}>
            Categories
          </Link>
          <Link to="/admin/videos" style={navStyle}>
            Videos
          </Link>
          <Link to="/admin/payments" style={navStyle}>
            Payments
          </Link>
        </nav>
      </header>

      <main style={{ maxWidth: "1150px", margin: "0 auto", padding: "30px" }}>
        <div style={{ marginBottom: "28px" }}>
          <h1 style={{ fontSize: "28px", margin: 0 }}>Customer Management</h1>

          <p style={{ color: "#999", fontSize: "14px" }}>
            View and search registered LenjyMedia customers.
          </p>
        </div>

        <section
          style={{
            background: "#191919",
            border: "1px solid #303030",
            borderRadius: "10px",
            padding: "22px",
            marginBottom: "22px",
          }}
        >
          <form
            onSubmit={handleSearch}
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by customer name, email or phone..."
              style={{
                flex: 1,
                minWidth: "220px",
                padding: "12px",
                background: "#101010",
                border: "1px solid #444",
                borderRadius: "6px",
                color: "#fff",
                fontSize: "14px",
              }}
            />

            <button type="submit" style={buttonStyle}>
              Search
            </button>

            <button
              type="button"
              onClick={handleReset}
              style={{
                ...buttonStyle,
                background: "#333",
                color: "#fff",
              }}
            >
              Reset
            </button>
          </form>
        </section>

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

        <section
          style={{
            background: "#191919",
            border: "1px solid #303030",
            borderRadius: "10px",
            padding: "22px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
            }}
          >
            <h2 style={{ fontSize: "19px", margin: 0 }}>
              Registered Customers
            </h2>

            <span style={{ color: "#d4a63f", fontSize: "13px" }}>
              {total} customers
            </span>
          </div>

          {loading ? (
            <p style={{ color: "#999" }}>Loading customers...</p>
          ) : customers.length === 0 ? (
            <p style={{ color: "#999" }}>No customers found.</p>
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
                    <th style={cellStyle}>ID</th>
                    <th style={cellStyle}>Full Name</th>
                    <th style={cellStyle}>Email</th>
                    <th style={cellStyle}>Phone</th>
                    <th style={cellStyle}>Registered</th>
                  </tr>
                </thead>

                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer.id}>
                      <td style={bodyCellStyle}>#{customer.id}</td>

                      <td style={bodyCellStyle}>{customer.full_name}</td>

                      <td style={bodyCellStyle}>{customer.email}</td>

                      <td style={bodyCellStyle}>
                        {customer.phone || "Not provided"}
                      </td>

                      <td style={bodyCellStyle}>
                        {formatDate(customer.created_at)}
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

const navStyle = {
  color: "#aaa",
  textDecoration: "none",
  fontSize: "13px",
};

const buttonStyle = {
  background: "#d4a63f",
  color: "#111",
  border: "none",
  borderRadius: "6px",
  padding: "12px 20px",
  fontWeight: 700,
  cursor: "pointer",
};

const cellStyle = {
  padding: "13px",
  borderBottom: "1px solid #333",
};

const bodyCellStyle = {
  padding: "13px",
  borderBottom: "1px solid #333",
  color: "#ccc",
  fontSize: "13px",
};

export default AdminCustomers;
