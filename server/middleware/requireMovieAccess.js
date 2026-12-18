
const pool = require("../config/db");

async function requireMovieAccess(req, res, next) {
  try {
    const customerId = req.session?.customerId;
    const movieId = Number(req.params.movieId);

    if (!customerId) {
      return res.status(401).json({
        success: false,
        message: "Please log in to watch movies.",
      });
    }

    if (!Number.isInteger(movieId) || movieId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid movie ID.",
      });
    }

    const movieResult = await pool.query(
      `SELECT id, title, access_type, video_key
       FROM movies
       WHERE id = $1 AND status = 'published'`,
      [movieId]
    );

    if (movieResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Movie not found or not published.",
      });
    }

    const movie = movieResult.rows[0];

    if (movie.access_type === "premium") {
      const paymentResult = await pool.query(
        `SELECT id
         FROM payments
         WHERE customer_id = $1
           AND movie_id = $2
           AND status = 'verified'
         LIMIT 1`,
        [customerId, movieId]
      );

      if (paymentResult.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: "Payment verification is required to watch this movie.",
          requires_payment: true,
        });
      }
    }

    req.movie = movie;
    next();
  } catch (error) {
    console.error("Movie access authorization error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to authorize movie playback.",
    });
  }
}

module.exports = requireMovieAccess;
