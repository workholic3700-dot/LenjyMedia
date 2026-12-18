
const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../config/db");
const { normalizePhoneNumber } = require("../utils/phoneUtils");

const router = express.Router();

// CUSTOMER REGISTRATION
router.post("/register", async (req, res) => {
  try {
    const { full_name, email, phone, password, country } = req.body;

    if (!full_name || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: "Full name, email, phone number and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    const selectedCountry = country || "Tanzania";

    if (!["Tanzania", "Kenya"].includes(selectedCountry)) {
      return res.status(400).json({
        success: false,
        message: "Please select Tanzania or Kenya.",
      });
    }

    const normalizedPhone = normalizePhoneNumber(phone, selectedCountry);

    if (!normalizedPhone) {
      return res.status(400).json({
        success: false,
        message:
          selectedCountry === "Tanzania"
            ? "Enter a valid Tanzanian phone number, e.g. 0712345678 or +255712345678."
            : "Enter a valid Kenyan phone number, e.g. 0712345678 or +254712345678.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingCustomer = await pool.query(
      "SELECT id FROM customers WHERE LOWER(email) = $1",
      [normalizedEmail]
    );

    if (existingCustomer.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO customers
       (full_name, email, phone, password_hash, country)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, full_name, email, phone, country, created_at`,
      [
        full_name.trim(),
        normalizedEmail,
        normalizedPhone,
        passwordHash,
        selectedCountry,
      ]
    );

    req.session.customerId = result.rows[0].id;

    req.session.save((error) => {
      if (error) {
        console.error(error);
        return res.status(500).json({
          success: false,
          message: "Account created, but login could not be established.",
        });
      }

      res.status(201).json({
        success: true,
        message: "Account created successfully!",
        customer: result.rows[0],
      });
    });
  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to register customer.",
    });
  }
});

// CUSTOMER LOGIN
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
      "SELECT * FROM customers WHERE LOWER(email) = $1",
      [email.trim().toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const customer = result.rows[0];

    const passwordMatch = await bcrypt.compare(
      password,
      customer.password_hash
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    req.session.customerId = customer.id;

    req.session.save((error) => {
      if (error) {
        console.error(error);
        return res.status(500).json({
          success: false,
          message: "Unable to establish login session.",
        });
      }

      res.json({
        success: true,
        message: "Login successful!",
        customer: {
          id: customer.id,
          full_name: customer.full_name,
          email: customer.email,
          phone: customer.phone,
          country: customer.country,
        },
      });
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to login.",
    });
  }
});

// GET LOGGED-IN CUSTOMER
router.get("/me", async (req, res) => {
  try {
    if (!req.session.customerId) {
      return res.status(401).json({
        success: false,
        message: "Please log in.",
      });
    }

    const result = await pool.query(
      `SELECT id, full_name, email, phone, country, created_at
       FROM customers WHERE id = $1`,
      [req.session.customerId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Customer account not found.",
      });
    }

    res.json({
      success: true,
      customer: result.rows[0],
    });
  } catch (error) {
    console.error("Customer profile error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve customer profile.",
    });
  }
});

// CUSTOMER LOGOUT
router.post("/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        success: false,
        message: "Unable to log out.",
      });
    }

    res.clearCookie("lenjymedia.sid");

    res.json({
      success: true,
      message: "Logged out successfully.",
    });
  });
});

module.exports = router;
