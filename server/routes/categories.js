
const express = require("express");
const pool = require("../config/db");
const requireAdmin = require("../middleware/adminAuth");

const router = express.Router();

// PUBLIC: Get all categories
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM categories ORDER BY name ASC"
    );

    res.json({
      success: true,
      categories: result.rows,
    });
  } catch (error) {
    console.error("Fetch categories error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch categories.",
    });
  }
});

// ADMIN: Create category
router.post("/", requireAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    const result = await pool.query(
      `INSERT INTO categories (name, description)
       VALUES ($1, $2)
       RETURNING *`,
      [name.trim(), description || null]
    );

    res.status(201).json({
      success: true,
      message: "Category created successfully!",
      category: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Category already exists.",
      });
    }

    console.error("Create category error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create category.",
    });
  }
});

// ADMIN: Update category
router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    const result = await pool.query(
      `UPDATE categories
       SET name = $1, description = $2
       WHERE id = $3
       RETURNING *`,
      [name.trim(), description || null, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    res.json({
      success: true,
      message: "Category updated successfully!",
      category: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Category name already exists.",
      });
    }

    console.error("Update category error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update category.",
    });
  }
});

// ADMIN: Delete category
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM categories WHERE id = $1 RETURNING *",
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    res.json({
      success: true,
      message: "Category deleted successfully!",
    });
  } catch (error) {
    console.error("Delete category error:", error);

    if (error.code === "23503") {
      return res.status(409).json({
        success: false,
        message: "This category is assigned to movies and cannot be deleted.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to delete category.",
    });
  }
});

module.exports = router;
