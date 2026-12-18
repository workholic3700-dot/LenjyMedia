import { useEffect, useMemo, useState } from "react";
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

type SortOption =
  | "newest"
  | "oldest"
  | "title-asc"
  | "title-desc"
  | "price-low"
  | "price-high";

function Movies() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedType, setSelectedType] = useState("All");
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const fetchMovies = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/movies`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load movies.");
      }

      setMovies(Array.isArray(data.movies) ? data.movies : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load movies.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadMovies = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/movies`, {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load movies.");
        }

        if (!cancelled) {
          setMovies(Array.isArray(data.movies) ? data.movies : []);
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

    loadMovies();

    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const names = movies
      .map((movie) => movie.category_name)
      .filter((name): name is string => Boolean(name));

    return ["All", ...Array.from(new Set(names)).sort()];
  }, [movies]);

  const filteredMovies = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    const result = movies.filter((movie) => {
      const matchesSearch =
        movie.title.toLowerCase().includes(normalizedSearch) ||
        (movie.description || "").toLowerCase().includes(normalizedSearch);

      const matchesCategory =
        selectedCategory === "All" || movie.category_name === selectedCategory;

      const matchesType =
        selectedType === "All" || movie.access_type === selectedType;

      return matchesSearch && matchesCategory && matchesType;
    });

    return [...result].sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return (a.release_year || 0) - (b.release_year || 0);

        case "title-asc":
          return a.title.localeCompare(b.title);

        case "title-desc":
          return b.title.localeCompare(a.title);

        case "price-low":
          return Number(a.price) - Number(b.price);

        case "price-high":
          return Number(b.price) - Number(a.price);

        case "newest":
        default:
          return (b.release_year || 0) - (a.release_year || 0);
      }
    });
  }, [movies, search, selectedCategory, selectedType, sortBy]);

  const formatMoney = (amount: number | string) =>
    new Intl.NumberFormat("en-TZ", {
      style: "currency",
      currency: "TZS",
      maximumFractionDigits: 0,
    }).format(Number(amount));

  const posterUrl = (key: string | null) => {
    if (!key) return null;
    return `/uploads/posters/${key.replace(/^posters\//, "")}`;
  };

  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("All");
    setSelectedType("All");
    setSortBy("newest");
  };

  const freeCount = movies.filter(
    (movie) => movie.access_type === "free",
  ).length;

  const premiumCount = movies.filter(
    (movie) => movie.access_type === "premium",
  ).length;

  return (
    <main className="movies-page">
      <section className="movies-hero">
        <div className="movies-hero-content">
          <p className="movies-eyebrow">EXPLORE LENJYMEDIA</p>

          <h1>
            Discover Your Next
            <span> Favourite Movie</span>
          </h1>

          <p className="movies-hero-description">
            Explore our collection of movies, discover new stories, and find
            something worth watching.
          </p>

          <div className="movies-hero-stats">
            <div>
              <strong>{movies.length}</strong>
              <span>Total Movies</span>
            </div>

            <div>
              <strong>{freeCount}</strong>
              <span>Free Movies</span>
            </div>

            <div>
              <strong>{premiumCount}</strong>
              <span>Premium Movies</span>
            </div>
          </div>
        </div>
      </section>

      <section className="movies-content">
        <div className="movies-section-heading">
          <div>
            <p className="movies-section-label">OUR COLLECTION</p>
            <h2>Browse Movies</h2>
            <p>Find your next favourite movie.</p>
          </div>
        </div>

        <div className="movies-filters">
          <div className="movies-search">
            <span>⌕</span>

            <input
              type="search"
              placeholder="Search movies..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search movies"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            aria-label="Filter by category"
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category === "All" ? "All Categories" : category}
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(event) => setSelectedType(event.target.value)}
            aria-label="Filter by movie type"
          >
            <option value="All">All Movies</option>
            <option value="free">Free Movies</option>
            <option value="premium">Premium Movies</option>
          </select>

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as SortOption)}
            aria-label="Sort movies"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="title-asc">Title: A–Z</option>
            <option value="title-desc">Title: Z–A</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
          </select>
        </div>

        <div className="movies-results-bar">
          <p>
            {loading
              ? "Loading movies..."
              : `${filteredMovies.length} movie${filteredMovies.length === 1 ? "" : "s"} found`}
          </p>

          <button type="button" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>

        {loading ? (
          <div className="movies-message">
            <div className="movies-loader" />
            <p>Discovering movies for you...</p>
          </div>
        ) : error ? (
          <div className="movies-message">
            <h2>Unable to load movies</h2>
            <p>{error}</p>

            <button
              type="button"
              className="movies-retry-button"
              onClick={fetchMovies}
            >
              Try Again
            </button>
          </div>
        ) : filteredMovies.length === 0 ? (
          <div className="movies-message">
            <div className="movies-empty-icon">🎬</div>
            <h2>No Movies Found</h2>
            <p>We couldn't find any movies matching your search or filters.</p>

            <button
              type="button"
              className="movies-retry-button"
              onClick={clearFilters}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="movies-grid">
            {filteredMovies.map((movie) => (
              <Link
                to={`/movies/${movie.id}`}
                key={movie.id}
                className="movies-card"
              >
                <div className="movies-poster">
                  {posterUrl(movie.poster_key) ? (
                    <img
                      src={posterUrl(movie.poster_key)!}
                      alt={`${movie.title} poster`}
                      loading="lazy"
                    />
                  ) : (
                    <div className="movies-no-poster">
                      <span>🎬</span>
                      <p>NO POSTER AVAILABLE</p>
                    </div>
                  )}

                  <span
                    className={`movies-badge ${
                      movie.access_type === "premium" ? "premium" : "free"
                    }`}
                  >
                    {movie.access_type === "premium" ? "PREMIUM" : "FREE"}
                  </span>

                  <div className="movies-poster-overlay">
                    <span>VIEW MOVIE →</span>
                  </div>
                </div>

                <div className="movies-card-info">
                  <h3>{movie.title}</h3>

                  <p className="movies-metadata">
                    {movie.release_year || "Year unavailable"}
                    {movie.duration_minutes
                      ? ` • ${movie.duration_minutes} min`
                      : ""}
                  </p>

                  {movie.category_name && (
                    <p className="movies-category">{movie.category_name}</p>
                  )}

                  <p className="movies-description">
                    {movie.description || "Discover this movie on LenjyMedia."}
                  </p>

                  <div className="movies-card-footer">
                    <strong
                      className={
                        movie.access_type === "premium"
                          ? "premium-price"
                          : "free-price"
                      }
                    >
                      {movie.access_type === "premium"
                        ? formatMoney(movie.price)
                        : "Free"}
                    </strong>

                    <span>View Details →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <style>{`
        .movies-page {
          min-height: 100vh;
          background: #090909;
          color: #fff;
        }

        .movies-hero {
          padding: 75px 8%;
          background:
            radial-gradient(ellipse at 80% 50%, #332613 0%, transparent 45%),
            linear-gradient(110deg, #101010, #17130d);
          border-bottom: 1px solid #292929;
        }

        .movies-hero-content {
          max-width: 800px;
        }

        .movies-eyebrow,
        .movies-section-label {
          color: #d6a64f;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .movies-hero h1 {
          font-family: Outfit, sans-serif;
          font-size: clamp(38px, 5vw, 60px);
          line-height: 1.15;
          margin: 20px 0;
          letter-spacing: -1.5px;
        }

        .movies-hero h1 span {
          display: block;
          color: #d6a64f;
        }

        .movies-hero-description {
          color: #aaa;
          font-size: 15px;
          line-height: 1.8;
          max-width: 550px;
        }

        .movies-hero-stats {
          display: flex;
          flex-wrap: wrap;
          gap: 45px;
          margin-top: 40px;
        }

        .movies-hero-stats div {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .movies-hero-stats strong {
          color: #d6a64f;
          font-size: 23px;
          font-family: Outfit, sans-serif;
        }

        .movies-hero-stats span {
          color: #999;
          font-size: 12px;
        }

        .movies-content {
          padding: 55px 8% 85px;
        }

        .movies-section-heading {
          margin-bottom: 25px;
        }

        .movies-section-heading h2 {
          font-family: Outfit, sans-serif;
          font-size: 30px;
          margin: 10px 0;
        }

        .movies-section-heading > div > p:last-child {
          color: #999;
          font-size: 13px;
        }

        .movies-filters {
          display: grid;
          grid-template-columns: minmax(220px, 2fr) repeat(3, minmax(145px, 1fr));
          gap: 12px;
          margin-bottom: 22px;
        }

        .movies-search {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #151515;
          border: 1px solid #363636;
          border-radius: 6px;
          padding: 0 13px;
        }

        .movies-search span {
          color: #d6a64f;
          font-size: 23px;
        }

        .movies-search input {
          width: 100%;
          min-width: 0;
          background: transparent !important;
          border: none !important;
          outline: none;
          color: #fff;
          padding: 13px 0;
        }

        .movies-search input:focus {
          border: none;
        }

        .movies-filters select {
          min-width: 0;
          width: 100%;
          padding: 13px;
          background: #151515;
          border: 1px solid #363636;
          border-radius: 6px;
          color: #ddd;
          font-size: 13px;
        }

        .movies-filters select:focus {
          border-color: #d6a64f;
        }

        .movies-results-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 25px;
        }

        .movies-results-bar p {
          color: #999;
          font-size: 13px;
        }

        .movies-results-bar button {
          background: transparent;
          color: #d6a64f;
          border: 1px solid #59471f;
          padding: 9px 14px;
          border-radius: 5px;
          font-size: 12px;
        }

        .movies-results-bar button:hover {
          background: #d6a64f;
          color: #111;
        }

        .movies-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
          gap: 25px;
        }

        .movies-card {
          min-width: 0;
          background: #151515;
          border: 1px solid #292929;
          border-radius: 9px;
          overflow: hidden;
          color: #fff;
          transition: transform 0.25s, border-color 0.25s;
        }

        .movies-card:hover {
          transform: translateY(-5px);
          border-color: #9b7738;
        }

        .movies-poster {
          height: 300px;
          position: relative;
          overflow: hidden;
          background: #202020;
        }

        .movies-poster img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.4s;
        }

        .movies-card:hover .movies-poster img {
          transform: scale(1.06);
        }

        .movies-no-poster {
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          color: #777;
        }

        .movies-no-poster span {
          font-size: 40px;
        }

        .movies-no-poster p {
          font-size: 10px;
          letter-spacing: 1px;
        }

        .movies-badge {
          position: absolute;
          top: 12px;
          left: 12px;
          padding: 7px 10px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 800;
          color: #111;
        }

        .movies-badge.free {
          background: #287e4c;
          color: #fff;
        }

        .movies-badge.premium {
          background: #d6a64f;
        }

        .movies-poster-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          justify-content: center;
          align-items: center;
          background: #0008;
          opacity: 0;
          transition: opacity 0.3s;
        }

        .movies-poster-overlay span {
          color: #d6a64f;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .movies-card:hover .movies-poster-overlay {
          opacity: 1;
        }

        .movies-card-info {
          padding: 17px;
        }

        .movies-card-info h3 {
          font-family: Outfit, sans-serif;
          font-size: 17px;
          margin-bottom: 9px;
          overflow-wrap: anywhere;
        }

        .movies-metadata {
          color: #999;
          font-size: 12px;
        }

        .movies-category {
          color: #d6a64f;
          font-size: 12px;
          margin-top: 9px;
        }

        .movies-description {
          color: #aaa;
          font-size: 12px;
          line-height: 1.7;
          margin-top: 12px;
          min-height: 42px;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .movies-card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-top: 16px;
          font-size: 12px;
        }

        .movies-card-footer span {
          color: #d6a64f;
        }

        .premium-price {
          color: #e3b64e;
        }

        .free-price {
          color: #70d6a1;
        }

        .movies-message {
          text-align: center;
          padding: 75px 20px;
          background: #141414;
          border: 1px solid #292929;
          border-radius: 9px;
          color: #aaa;
        }

        .movies-message h2 {
          color: #fff;
          font-family: Outfit, sans-serif;
          margin-bottom: 12px;
        }

        .movies-message p {
          font-size: 13px;
          line-height: 1.7;
        }

        .movies-empty-icon {
          font-size: 38px;
          margin-bottom: 15px;
        }

        .movies-retry-button {
          background: #d6a64f;
          color: #111;
          border: none;
          border-radius: 5px;
          padding: 12px 20px;
          margin-top: 20px;
          font-weight: 700;
        }

        .movies-retry-button:hover {
          background: #efc36e;
        }

        .movies-loader {
          width: 35px;
          height: 35px;
          border: 3px solid #444;
          border-top-color: #d6a64f;
          border-radius: 50%;
          animation: movies-spin 0.8s linear infinite;
          margin: 0 auto 18px;
        }

        @keyframes movies-spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 1000px) {
          .movies-filters {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .movies-search {
            grid-column: 1 / -1;
          }
        }

        @media (max-width: 600px) {
          .movies-hero {
            padding: 55px 6%;
          }

          .movies-hero h1 {
            font-size: 38px;
          }

          .movies-hero-stats {
            gap: 25px;
          }

          .movies-content {
            padding: 40px 5% 60px;
          }

          .movies-section-heading h2 {
            font-size: 25px;
          }

          .movies-filters {
            grid-template-columns: 1fr 1fr;
            gap: 10px;
          }

          .movies-search {
            grid-column: 1 / -1;
          }

          .movies-filters select {
            font-size: 12px;
            padding: 11px 8px;
          }

          .movies-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 14px;
          }

          .movies-poster {
            height: 220px;
          }

          .movies-card-info {
            padding: 12px;
          }

          .movies-card-info h3 {
            font-size: 14px;
          }

          .movies-description {
            font-size: 11px;
          }

          .movies-card-footer {
            font-size: 10px;
            flex-wrap: wrap;
          }
        }

        @media (max-width: 380px) {
          .movies-hero h1 {
            font-size: 33px;
          }

          .movies-grid {
            gap: 10px;
          }

          .movies-poster {
            height: 190px;
          }

          .movies-card-info {
            padding: 10px;
          }

          .movies-card-footer {
            flex-direction: column;
            align-items: flex-start;
          }
        }
      `}</style>
    </main>
  );
}

export default Movies;
