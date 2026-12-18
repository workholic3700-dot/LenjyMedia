import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="lenjy-footer">
      <div className="lenjy-footer-main">
        <div className="lenjy-footer-brand">
          <Link to="/" className="lenjy-footer-logo">
            LENJY<span>MEDIA</span>
          </Link>

          <p>
            Your destination for great entertainment. Discover movies, enjoy
            free content, and unlock premium experiences with LenjyMedia.
          </p>
        </div>

        <div className="lenjy-footer-column">
          <h3>Explore</h3>
          <Link to="/">Home</Link>
          <Link to="/movies">Browse Movies</Link>
          <Link to="/login">Sign In</Link>
          <Link to="/register">Create Account</Link>
        </div>

        <div className="lenjy-footer-column">
          <h3>My Account</h3>
          <Link to="/account">My Account</Link>
          <Link to="/movies">Free Movies</Link>
          <Link to="/movies">Premium Movies</Link>
        </div>

        <div className="lenjy-footer-column">
          <h3>LenjyMedia</h3>
          <p>Entertainment made accessible.</p>
          <p>Watch anytime, wherever you are.</p>
        </div>
      </div>

      <div className="lenjy-footer-bottom">
        <p>© {new Date().getFullYear()} LenjyMedia. All rights reserved.</p>

        <p>Made for movie lovers.</p>
      </div>

      <style>{`
        .lenjy-footer {
          background: #080808;
          border-top: 1px solid #292929;
          padding: 55px 8% 20px;
          color: #a1a1aa;
        }

        .lenjy-footer-main {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1.3fr;
          gap: 45px;
          padding-bottom: 45px;
        }

        .lenjy-footer-logo {
          display: inline-block;
          color: #d6a64f;
          font-family: Outfit, sans-serif;
          font-size: 25px;
          font-weight: 900;
          letter-spacing: 1px;
          margin-bottom: 18px;
        }

        .lenjy-footer-logo span {
          color: #fff;
        }

        .lenjy-footer-brand p {
          max-width: 340px;
          font-size: 13px;
          line-height: 1.9;
        }

        .lenjy-footer-column {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 13px;
        }

        .lenjy-footer-column h3 {
          color: #fff;
          font-family: Outfit, sans-serif;
          font-size: 16px;
          margin-bottom: 5px;
        }

        .lenjy-footer-column a,
        .lenjy-footer-column p {
          color: #a1a1aa;
          font-size: 13px;
          line-height: 1.7;
          transition: color 0.2s;
        }

        .lenjy-footer-column a:hover {
          color: #d6a64f;
        }

        .lenjy-footer-bottom {
          border-top: 1px solid #292929;
          padding-top: 22px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          font-size: 12px;
        }

        @media (max-width: 850px) {
          .lenjy-footer-main {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 35px;
          }
        }

        @media (max-width: 500px) {
          .lenjy-footer {
            padding: 40px 6% 20px;
          }

          .lenjy-footer-main {
            grid-template-columns: 1fr 1fr;
            gap: 30px 20px;
          }

          .lenjy-footer-brand {
            grid-column: 1 / -1;
          }

          .lenjy-footer-bottom {
            flex-direction: column;
            align-items: flex-start;
            line-height: 1.7;
          }
        }
      `}</style>
    </footer>
  );
}

export default Footer;
