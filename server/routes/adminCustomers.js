
const express = require("express");
const pool = require("../config/db");
const requireAdmin = require("../middleware/adminAuth");

const router = express.Router();

// GET /api/admin/customers
// GET /api/admin/customers?q=john
router.get("/", requireAdmin, async (req, res) => {
  try {
    const search = String(req.query.q || "").trim();

    const result = await pool.query(
      `SELECT
         id,
         full_name,
         email,
         phone,
         created_at
       FROM customers
       WHERE
         $1 = ''
         OR full_name ILIKE $2
         OR email ILIKE $2
         OR phone ILIKE $2
       ORDER BY created_at DESC`,
      [search, `%${search}%`]
    );

    res.json({
      success: true,
      total: result.rows.length,
      customers: result.rows,
    });
  } catch (error) {
    console.error("Admin customers error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve customers.",
    });
  }
});

module.exports = router;
