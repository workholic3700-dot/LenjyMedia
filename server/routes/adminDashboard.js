
const express = require("express");
const pool = require("../config/db");
const requireAdmin = require("../middleware/adminAuth");

const router = express.Router();

// ADMIN: Dashboard overview
router.get("/", requireAdmin, async (req, res) => {
  try {
    const [
      movieStats,
      customerStats,
      paymentStats,
      recentPayments,
    ] = await Promise.all([
      // Movie statistics
      pool.query(`
        SELECT
          COUNT(*) AS total_movies,
          COUNT(*) FILTER (
            WHERE status = 'published'
          ) AS published_movies,
          COUNT(*) FILTER (
            WHERE status = 'draft'
          ) AS draft_movies,
          COUNT(*) FILTER (
            WHERE access_type = 'free'
          ) AS free_movies,
          COUNT(*) FILTER (
            WHERE access_type = 'premium'
          ) AS premium_movies
        FROM movies
      `),

      // Customer statistics
      pool.query(`
        SELECT COUNT(*) AS total_customers
        FROM customers
      `),

      // Payment and revenue statistics
      pool.query(`
        SELECT
          COUNT(*) AS total_payments,
          COUNT(*) FILTER (
            WHERE status = 'pending'
          ) AS pending_payments,
          COUNT(*) FILTER (
            WHERE status = 'verified'
          ) AS verified_payments,
          COUNT(*) FILTER (
            WHERE status = 'failed'
          ) AS failed_payments,
          COALESCE(
            SUM(amount) FILTER (
              WHERE status = 'verified'
            ), 0
          ) AS total_revenue
        FROM payments
      `),

      // Latest customer payments
      pool.query(`
        SELECT
          p.id,
          p.amount,
          p.currency,
          p.payment_method,
          p.transaction_reference,
          p.status,
          p.created_at,
          c.full_name AS customer_name,
          c.email AS customer_email,
          m.title AS movie_title
        FROM payments p
        JOIN customers c ON c.id = p.customer_id
        JOIN movies m ON m.id = p.movie_id
        ORDER BY p.created_at DESC
        LIMIT 10
      `),
    ]);

    const movies = movieStats.rows[0];
    const customers = customerStats.rows[0];
    const payments = paymentStats.rows[0];

    res.json({
      success: true,
      dashboard: {
        movies: {
          total: Number(movies.total_movies),
          published: Number(movies.published_movies),
          drafts: Number(movies.draft_movies),
          free: Number(movies.free_movies),
          premium: Number(movies.premium_movies),
        },

        customers: {
          total: Number(customers.total_customers),
        },

        payments: {
          total: Number(payments.total_payments),
          pending: Number(payments.pending_payments),
          verified: Number(payments.verified_payments),
          failed: Number(payments.failed_payments),
          revenue: Number(payments.total_revenue),
          currency: "TZS",
        },

        recentPayments: recentPayments.rows,
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load dashboard statistics.",
    });
  }
});

module.exports = router;
