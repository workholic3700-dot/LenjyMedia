
const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const pool = require("../config/db");
const requireAdmin = require("../middleware/adminAuth");

const router = express.Router();

const posterDirectory = path.resolve(__dirname, "../uploads/posters");

fs.mkdirSync(posterDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, posterDirectory),
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
  },
});

const uploadPoster = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG and WEBP posters are allowed."));
    }
    cb(null, true);
  },
});

function deletePoster(posterKey) {
  if (!posterKey) return;

  const filename = path.basename(posterKey);
  const filePath = path.join(posterDirectory, filename);

  if (fs.existsSync(filePath)) {
    fs.unlink(filePath, (error) => {
      if (error) console.error("Poster cleanup error:", error);
    });
  }
}

// PUBLIC: List published movies
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT m.*, c.name AS category_name
       FROM movies m
       LEFT JOIN categories c ON c.id = m.category_id
       WHERE m.status = 'published'
       ORDER BY m.created_at DESC`
    );

    res.json({
      success: true,
      movies: result.rows,
    });
  } catch (error) {
    console.error("Get movies error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve movies.",
    });
  }
});

// ADMIN: List all movies, including drafts
router.get("/admin/all", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT m.*, c.name AS category_name
       FROM movies m
       LEFT JOIN categories c ON c.id = m.category_id
       ORDER BY m.created_at DESC`
    );

    res.json({
      success: true,
      movies: result.rows,
    });
  } catch (error) {
    console.error("Admin movies error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve admin movies.",
    });
  }
});

// PUBLIC: Get one published movie
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid movie ID.",
      });
    }

    const result = await pool.query(
      `SELECT m.*, c.name AS category_name
       FROM movies m
       LEFT JOIN categories c ON c.id = m.category_id
       WHERE m.id = $1 AND m.status = 'published'`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Movie not found.",
      });
    }

    res.json({
      success: true,
      movie: result.rows[0],
    });
  } catch (error) {
    console.error("Get movie error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve movie.",
    });
  }
});

// ADMIN: Create movie
router.post("/", requireAdmin, uploadPoster.single("poster"), async (req, res) => {
  try {
    const {
      title,
      description,
      category_id,
      release_year,
      duration_minutes,
      access_type,
      price,
      status,
    } = req.body;

    if (!title || !title.trim()) {
      if (req.file) deletePoster(req.file.filename);
      return res.status(400).json({
        success: false,
        message: "Movie title is required.",
      });
    }

    const accessType = access_type || "free";
    const moviePrice = accessType === "free" ? 0 : Number(price || 0);

    if (!["free", "premium"].includes(accessType) ||
        !Number.isFinite(moviePrice) || moviePrice < 0 ||
        (accessType === "premium" && moviePrice <= 0)) {
      if (req.file) deletePoster(req.file.filename);
      return res.status(400).json({
        success: false,
        message: "Please provide a valid access type and price.",
      });
    }

    const slug = `${title.trim().toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}-${Date.now()}`;

    const result = await pool.query(
      `INSERT INTO movies
       (title, slug, description, category_id, release_year,
        duration_minutes, poster_key, access_type, price, status, uploaded_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        title.trim(),
        slug,
        description || null,
        category_id || null,
        release_year || null,
        duration_minutes || null,
        req.file ? `posters/${req.file.filename}` : null,
        accessType,
        moviePrice,
        status || "draft",
        req.session.adminId,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Movie added successfully!",
      movie: result.rows[0],
    });
  } catch (error) {
    if (req.file) deletePoster(req.file.filename);
    console.error("Create movie error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to create movie.",
    });
  }
});

// ADMIN: Update movie
router.put("/:id", requireAdmin, uploadPoster.single("poster"), async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      if (req.file) deletePoster(req.file.filename);
      return res.status(400).json({
        success: false,
        message: "Invalid movie ID.",
      });
    }

    const existing = await pool.query(
      "SELECT * FROM movies WHERE id = $1",
      [id]
    );

    if (existing.rows.length === 0) {
      if (req.file) deletePoster(req.file.filename);
      return res.status(404).json({
        success: false,
        message: "Movie not found.",
      });
    }

    const old = existing.rows[0];
    const body = req.body;

    const accessType = body.access_type || old.access_type;
    const moviePrice = accessType === "free"
      ? 0
      : Number(body.price ?? old.price);

    if (!["free", "premium"].includes(accessType) ||
        !Number.isFinite(moviePrice) || moviePrice < 0 ||
        (accessType === "premium" && moviePrice <= 0)) {
      if (req.file) deletePoster(req.file.filename);
      return res.status(400).json({
        success: false,
        message: "Please provide a valid access type and price.",
      });
    }

    const posterKey = req.file
      ? `posters/${req.file.filename}`
      : old.poster_key;

    const result = await pool.query(
      `UPDATE movies SET
       title = $1,
       description = $2,
       category_id = $3,
       release_year = $4,
       duration_minutes = $5,
       poster_key = $6,
       access_type = $7,
       price = $8,
       status = $9,
       updated_at = CURRENT_TIMESTAMP
       WHERE id = $10
       RETURNING *`,
      [
        body.title?.trim() || old.title,
        body.description ?? old.description,
        body.category_id || null,
        body.release_year || null,
        body.duration_minutes || null,
        posterKey,
        accessType,
        moviePrice,
        body.status || old.status,
        id,
      ]
    );

    if (req.file && old.poster_key) {
      deletePoster(old.poster_key);
    }

    res.json({
      success: true,
      message: "Movie updated successfully!",
      movie: result.rows[0],
    });
  } catch (error) {
    if (req.file) deletePoster(req.file.filename);
    console.error("Update movie error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update movie.",
    });
  }
});

// ADMIN: Delete movie
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid movie ID.",
      });
    }

    const existing = await pool.query(
      "SELECT poster_key FROM movies WHERE id = $1",
      [id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Movie not found.",
      });
    }

    await pool.query("DELETE FROM movies WHERE id = $1", [id]);

    deletePoster(existing.rows[0].poster_key);

    res.json({
      success: true,
      message: "Movie deleted successfully!",
    });
  } catch (error) {
    console.error("Delete movie error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete movie. It may have payment records.",
    });
  }
});

module.exports = router;
