
const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../config/db");

const router = express.Router();

// ADMIN LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const result = await pool.query(
      "SELECT * FROM admins WHERE LOWER(email) = $1",
      [email.trim().toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const admin = result.rows[0];

    const passwordMatch = await bcrypt.compare(
      password,
      admin.password_hash
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Prevent an existing customer session from becoming an admin session.
    req.session.regenerate((error) => {
      if (error) {
        console.error(error);
        return res.status(500).json({
          success: false,
          message: "Unable to establish admin session.",
        });
      }

      req.session.adminId = admin.id;

      req.session.save((saveError) => {
        if (saveError) {
          console.error(saveError);
          return res.status(500).json({
            success: false,
            message: "Unable to save admin session.",
          });
        }

        res.json({
          success: true,
          message: "Admin login successful!",
          admin: {
            id: admin.id,
            full_name: admin.full_name,
            email: admin.email,
            role: admin.role,
          },
        });
      });
    });
  } catch (error) {
    console.error("Admin login error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to login.",
    });
  }
});

// GET LOGGED-IN ADMIN
router.get("/me", async (req, res) => {
  try {
    if (!req.session.adminId) {
      return res.status(401).json({
        success: false,
        message: "Admin authentication required.",
      });
    }

    const result = await pool.query(
      `SELECT id, full_name, email, role
       FROM admins WHERE id = $1`,
      [req.session.adminId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Admin account not found.",
      });
    }

    res.json({
      success: true,
      admin: result.rows[0],
    });
  } catch (error) {
    console.error("Admin profile error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve admin profile.",
    });
  }
});

// ADMIN LOGOUT
router.post("/logout", (req, res) => {
  if (!req.session.adminId) {
    return res.status(401).json({
      success: false,
      message: "Admin authentication required.",
    });
  }

  req.session.destroy((error) => {
    if (error) {
      console.error(error);

      return res.status(500).json({
        success: false,
        message: "Unable to log out.",
      });
    }

    res.clearCookie("lenjymedia.sid");

    res.json({
      success: true,
      message: "Admin logged out successfully.",
    });
  });
});

module.exports = router;
