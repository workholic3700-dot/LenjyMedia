import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { customer, loading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setMenuOpen(false);
    setError("");
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setError("");

      await logout();

      closeMenu();
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to log out.");
    } finally {
      setLoggingOut(false);
    }
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `lenjy-nav-link${isActive ? " active" : ""}`;

  const navigationLinks = (
    <>
      <NavLink to="/" end className={linkClass} onClick={closeMenu}>
        Home
      </NavLink>

      <NavLink to="/movies" className={linkClass} onClick={closeMenu}>
        Movies
      </NavLink>

      {!loading && customer && (
        <>
          <span className="lenjy-welcome">
            Welcome, {customer.full_name.split(" ")[0]}
          </span>

          <NavLink to="/account" className={linkClass} onClick={closeMenu}>
            My Account
          </NavLink>

          <button
            type="button"
            className="lenjy-logout-button"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? "Signing out..." : "Logout"}
          </button>
        </>
      )}

      {!loading && !customer && (
        <>
          <NavLink to="/login" className={linkClass} onClick={closeMenu}>
            Sign In
          </NavLink>

          <Link
            to="/register"
            className="lenjy-register-button"
            onClick={closeMenu}
          >
            Create Account
          </Link>
        </>
      )}
    </>
  );

  return (
    <header className="lenjy-header">
      <div className="lenjy-nav-container">
        <Link to="/" className="lenjy-logo" onClick={closeMenu}>
          LENJY<span>MEDIA</span>
        </Link>

        <nav className="lenjy-desktop-nav">{navigationLinks}</nav>

        <button
          type="button"
          onClick={() => setMenuOpen((previous) => !previous)}
          className="lenjy-menu-button"
          aria-label={
            menuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          aria-expanded={menuOpen}
          aria-controls="lenjy-mobile-navigation"
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </div>

      {menuOpen && (
        <>
          <button
            type="button"
            className="lenjy-menu-backdrop"
            aria-label="Close navigation menu"
            onClick={closeMenu}
          />

          <nav
            id="lenjy-mobile-navigation"
            className="lenjy-mobile-nav"
            aria-label="Mobile navigation"
          >
            {navigationLinks}
          </nav>
        </>
      )}

      {error && <p className="lenjy-nav-error">{error}</p>}

      <style>{`
        .lenjy-header {
          position: sticky;
          top: 0;
          z-index: 1000;
          background: #080808;
          border-bottom: 1px solid #292929;
        }

        .lenjy-nav-container {
          min-height: 75px;
          padding: 0 6%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          position: relative;
          z-index: 1002;
        }

        .lenjy-logo {
          color: #d6a64f;
          font-family: Outfit, sans-serif;
          font-size: 23px;
          font-weight: 900;
          letter-spacing: 1px;
          white-space: nowrap;
        }

        .lenjy-logo span {
          color: #fff;
        }

        .lenjy-desktop-nav {
          display: flex;
          align-items: center;
          gap: 28px;
        }

        .lenjy-nav-link {
          color: #ddd;
          text-decoration: none;
          font-size: 14px;
          transition: color 0.2s;
        }

        .lenjy-nav-link:hover,
        .lenjy-nav-link.active {
          color: #d6a64f;
        }

        .lenjy-welcome {
          color: #d6a64f;
          font-size: 14px;
        }

        .lenjy-register-button {
          background: #d6a64f;
          color: #111;
          padding: 11px 17px;
          border-radius: 5px;
          text-decoration: none;
          font-size: 14px;
          font-weight: 700;
          transition: background 0.2s;
        }

        .lenjy-register-button:hover {
          background: #efc36e;
        }

        .lenjy-logout-button {
          background: transparent;
          border: 1px solid #d6a64f;
          color: #d6a64f;
          padding: 10px 16px;
          border-radius: 5px;
          cursor: pointer;
          font: inherit;
        }

        .lenjy-logout-button:hover {
          background: #d6a64f;
          color: #111;
        }

        .lenjy-menu-button {
          display: none;
          background: transparent;
          color: #d6a64f;
          border: none;
          font-size: 26px;
          cursor: pointer;
          padding: 8px;
        }

        .lenjy-menu-backdrop {
          display: none;
        }

        .lenjy-mobile-nav {
          display: none;
        }

        .lenjy-nav-error {
          color: #ff9999;
          font-size: 13px;
          text-align: center;
          padding: 8px;
        }

        @media (max-width: 768px) {
          .lenjy-nav-container {
            min-height: 70px;
            padding: 0 5%;
          }

          .lenjy-desktop-nav {
            display: none;
          }

          .lenjy-menu-button {
            display: block;
          }

          .lenjy-menu-backdrop {
            display: block;
            position: fixed;
            inset: 70px 0 0;
            width: 100%;
            height: calc(100vh - 70px);
            background: #0009;
            border: none;
            z-index: 1000;
          }

          .lenjy-mobile-nav {
            position: absolute;
            top: 70px;
            left: 0;
            right: 0;
            background: #111;
            padding: 28px 24px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 23px;
            border-bottom: 1px solid #333;
            box-shadow: 0 15px 30px #0008;
            z-index: 1001;
          }

          .lenjy-mobile-nav .lenjy-nav-link {
            font-size: 16px;
          }

          .lenjy-mobile-nav .lenjy-register-button {
            width: 100%;
            max-width: 250px;
            text-align: center;
          }

          .lenjy-mobile-nav .lenjy-logout-button {
            width: 100%;
            max-width: 250px;
          }
        }

        @media (max-width: 380px) {
          .lenjy-logo {
            font-size: 19px;
          }
        }
      `}</style>
    </header>
  );
}

export default Navbar;
